from __future__ import annotations

import asyncio
import base64
import json
import math
import os
import re
import shutil
import subprocess
import tempfile
import time
from typing import Any, Dict, List, Optional, Tuple

import httpx
from dotenv import load_dotenv

from data.samples import LANGUAGE_LABELS, MAYURA_LANGUAGES

load_dotenv()


class SarvamAPIError(Exception):
    """Raised when a Sarvam API call fails or the API key is missing/invalid."""

    def __init__(self, message: str, status_code: int = 502) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class SarvamClient:
    """Modular async client for Sarvam Document AI, Sarvam 105B, and Bulbul v4 Pro TTS."""

    def __init__(self) -> None:
        self.default_api_key = os.getenv("SARVAM_API_KEY", "").strip()
        self.base_url = os.getenv("SARVAM_BASE_URL", "https://api.sarvam.ai").rstrip("/")
        self.token_factory_base_url = os.getenv(
            "SARVAM_TOKEN_FACTORY_BASE_URL", "https://api.sarvam.ai/v2"
        ).rstrip("/")
        self.llm_model = os.getenv("SARVAM_LLM_MODEL", "sarvam-105b")
        self.chat_model = os.getenv("SARVAM_CHAT_MODEL", "sarvam-105b-conversations")
        self.tts_model = os.getenv("SARVAM_TTS_MODEL", "bulbul:v4-pro")
        self.tts_fallback_model = os.getenv("SARVAM_TTS_FALLBACK_MODEL", "bulbul:v3")
        self.stt_model = os.getenv("SARVAM_STT_MODEL", "saaras:v4")
        self.voice_agent_id = os.getenv("SARVAM_VOICE_AGENT_ID", "").strip()
        # Session-scoped in-memory semantic report vectors (cleared per upload)
        self._session_vectors: Dict[str, List[Tuple[str, List[float]]]] = {}

    def resolve_key(self, api_key: Optional[str] = None) -> str:
        key = (api_key or "").strip() or self.default_api_key
        if not key:
            raise SarvamAPIError(
                "Sarvam API key is missing. Please add your key in Settings (⚙️).",
                status_code=401,
            )
        return key

    @staticmethod
    def _headers(api_key: str, json_content: bool = True) -> Dict[str, str]:
        headers = {"api-subscription-key": api_key}
        if json_content:
            headers["Content-Type"] = "application/json"
        return headers

    @staticmethod
    def _raise_for_sarvam_status(resp: httpx.Response, service_name: str) -> None:
        if resp.status_code in (401, 403):
            raise SarvamAPIError(
                "Sarvam API key is invalid or unauthorized. Please check your key in Settings (⚙️).",
                status_code=401,
            )
        if resp.status_code >= 400:
            detail = resp.text[:240]
            raise SarvamAPIError(
                f"{service_name} failed (HTTP {resp.status_code}): {detail}",
                status_code=502 if resp.status_code >= 500 else 400,
            )

    async def extract_document(
        self, file_bytes: bytes, filename: str, api_key: Optional[str] = None
    ) -> Tuple[str, dict]:
        """Step 1: Sarvam Document AI async job extraction (submit -> poll -> results)."""
        t0 = time.perf_counter()
        key = self.resolve_key(api_key)

        if filename.lower().endswith(".txt"):
            text = file_bytes.decode("utf-8", errors="replace").strip()
            if not text:
                raise SarvamAPIError("Uploaded text file is empty.", status_code=400)
            elapsed = int((time.perf_counter() - t0) * 1000)
            return text, {"ms": elapsed, "mode": "live", "model": "direct-text"}

        async with httpx.AsyncClient(timeout=45.0) as client:
            try:
                start_resp = await client.post(
                    f"{self.base_url}/doc-ai/v1/job/parse",
                    headers={"api-subscription-key": key},
                    files={"file": (filename, file_bytes)},
                    data={"output_format": "md"},
                )
            except httpx.HTTPError as exc:
                raise SarvamAPIError(
                    f"Could not connect to Sarvam Document AI: {type(exc).__name__}",
                    status_code=502,
                ) from exc

            self._raise_for_sarvam_status(start_resp, "Sarvam Document AI")
            start_data = start_resp.json()
            job_id = start_data.get("job_id")
            if not job_id:
                raise SarvamAPIError(
                    "Sarvam Document AI did not return a job_id.", status_code=502
                )

            # Poll job status until completed/failed (up to ~40 seconds)
            status = start_data.get("status", "pending")
            for _ in range(30):
                if status in ("completed", "partially_completed", "failed"):
                    break
                await asyncio.sleep(1.2)
                poll_resp = await client.get(
                    f"{self.base_url}/doc-ai/v1/job/{job_id}/status",
                    headers={"api-subscription-key": key},
                )
                self._raise_for_sarvam_status(poll_resp, "Sarvam Document AI Status")
                status = poll_resp.json().get("status", "pending")

            if status == "failed":
                raise SarvamAPIError(
                    "Sarvam Document AI could not process this file. Please upload a clearer JPG, PNG, or PDF.",
                    status_code=400,
                )
            if status not in ("completed", "partially_completed"):
                raise SarvamAPIError(
                    "Sarvam Document AI timed out while reading the document. Please try again.",
                    status_code=504,
                )

            results_resp = await client.get(
                f"{self.base_url}/doc-ai/v1/job/{job_id}/results",
                headers={"api-subscription-key": key},
            )
            self._raise_for_sarvam_status(results_resp, "Sarvam Document AI Results")
            results_json = results_resp.json()

        extracted_text = self._flatten_doc_ai_results(results_json)
        if not extracted_text:
            raise SarvamAPIError(
                "No readable text was detected in the uploaded document. Please upload a clearer photo or PDF.",
                status_code=400,
            )

        elapsed = int((time.perf_counter() - t0) * 1000)
        return extracted_text, {"ms": elapsed, "mode": "live", "model": "sarvam-doc-ai"}

    @staticmethod
    def _flatten_doc_ai_results(results_json: Dict[str, Any]) -> str:
        chunks: list[str] = []
        for doc in results_json.get("documents", []):
            if doc.get("markdown"):
                chunks.append(str(doc["markdown"]))
                continue
            if doc.get("text"):
                chunks.append(str(doc["text"]))
                continue
            for page in doc.get("pages", []):
                if page.get("markdown"):
                    chunks.append(str(page["markdown"]))
                    continue
                for block in page.get("blocks", []):
                    txt = (
                        block.get("text")
                        or block.get("markdown")
                        or block.get("content")
                        or ""
                    )
                    if txt:
                        chunks.append(str(txt).strip())
        return "\n".join(c for c in chunks if c).strip()

    async def simplify_medical_text(
        self,
        raw_text: str,
        language: str,
        voice_preset: str,
        api_key: Optional[str] = None,
    ) -> Tuple[dict, dict]:
        """Step 2: Sarvam 105B translation, simplification, and expressive script generation."""
        t0 = time.perf_counter()
        key = self.resolve_key(api_key)

        # Clean & trim extracted OCR text to ~6,000 chars
        cleaned_text = re.sub(r"[ \t]+", " ", raw_text)
        cleaned_text = re.sub(r"\n{2,}", "\n", cleaned_text).strip()[:6000]

        lang_label = LANGUAGE_LABELS.get(language, language)
        pace_hint = (
            "Use extra gentle, short, reassuring sentences suitable for an elderly parent."
            if voice_preset == "gentle_caregiver"
            else "Use the warm, calm, trustworthy tone of an experienced Indian family doctor."
        )

        system_prompt = (
            "You are SwasthyaVaani, an empathetic Indian family physician explaining a lab report or prescription. "
            "First, check if the provided document text is actually a medical pathology report, lab result, or prescription. "
            "If it is NOT a medical document (e.g., an ID card, event badge, receipt, or unrelated photo), set is_medical_document to false, "
            "politely explain in summary and full_narration_script that this is not a medical report, and leave lab_parameters/medicines empty. "
            "Otherwise, analyze ONLY the provided document text—NEVER invent or substitute values not in the document. "
            f"STRICT LANGUAGE: Write all human-readable text in {lang_label} ({language}) using its native script "
            "(keep medicine brand names, units like mg/dL, and dosage codes like 1-0-1 accurate). "
            f"{pace_hint} Return ONLY a compact, valid JSON object. No markdown fences, no commentary, no repetition."
        )

        primary_prompt = f"""Analyze ONLY the document below and return a compact valid JSON object in {lang_label} ({language}):
- is_medical_document: boolean (true ONLY if it is a lab report, pathology result, or medical prescription; false otherwise)
- report_type: "lab_report" | "prescription" | "mixed"
- summary: max 3-4 short sentences in {lang_label}
- lab_parameters: max 10 most clinically relevant parameters (prioritize abnormal/borderline + core values), each {{name, value (string), unit, reference_range, status ("normal"|"attention"|"urgent"), plain_meaning (1 short sentence in {lang_label})}}
- medicines: max 10 medicines, each {{name, dosage, timing_code, morning (bool), afternoon (bool), night (bool), food_instruction ("before_food"|"after_food"|"with_food"|"anytime"), purpose (1 short phrase in {lang_label}), safety_note (in {lang_label})}}
- safety_warnings: max 3-4 concise strings in {lang_label}
- doctor_questions: max 3-4 concise strings in {lang_label}
- full_narration_script: max 120-150 words warm spoken explanation in {lang_label}
- critical_safety_script: 1-2 short sentences in {lang_label} for the top safety rule
- stress_test_tokens: max 5 items {{token, category ("medicine_brand"|"dosage_pattern"|"unit"|"code_mix"|"date_or_number"), context_sentence}}

Document text:
{cleaned_text}"""

        retry_prompt = f"""Return ONLY a minimal valid JSON object in {lang_label} ({language}) for this document (top 6 parameters max, 2-sentence summary, max 80-word full_narration_script, max 3 safety_warnings, max 3 doctor_questions):
Keys: is_medical_document, report_type, summary, lab_parameters, medicines, safety_warnings, doctor_questions, full_narration_script, critical_safety_script.

Document text:
{cleaned_text[:3500]}"""

        attempts = [
            (primary_prompt, 4096),
            (retry_prompt, 3500),
        ]

        last_choice_info = ""
        async with httpx.AsyncClient(timeout=75.0) as client:
            for prompt_text, max_tok in attempts:
                try:
                    resp = await client.post(
                        f"{self.base_url}/v1/chat/completions",
                        headers=self._headers(key),
                        json={
                            "model": self.llm_model,
                            "reasoning_effort": "low",
                            "response_format": {"type": "json_object"},
                            "messages": [
                                {"role": "system", "content": system_prompt},
                                {"role": "user", "content": prompt_text},
                            ],
                            "temperature": 0.2,
                            "max_tokens": max_tok,
                        },
                    )
                except httpx.HTTPError as exc:
                    raise SarvamAPIError(
                        f"Could not connect to Sarvam 105B: {type(exc).__name__}",
                        status_code=502,
                    ) from exc

                self._raise_for_sarvam_status(resp, "Sarvam 105B")
                body = resp.json()
                choice = body.get("choices", [{}])[0]
                finish_reason = choice.get("finish_reason")
                msg = choice.get("message", {})
                content = msg.get("content") or ""
                parsed = self._extract_json(content) if isinstance(content, str) else None

                if parsed and "summary" in parsed and finish_reason != "length":
                    normalized = self._normalize_explanation(parsed)
                    elapsed = int((time.perf_counter() - t0) * 1000)
                    return normalized, {"ms": elapsed, "mode": "live", "model": self.llm_model}

                # Even if finish_reason was length, accept if JSON still parsed cleanly with summary
                if parsed and "summary" in parsed:
                    normalized = self._normalize_explanation(parsed)
                    elapsed = int((time.perf_counter() - t0) * 1000)
                    return normalized, {"ms": elapsed, "mode": "live", "model": self.llm_model}

                last_choice_info = f"finish={finish_reason}, len={len(content)}"

        raise SarvamAPIError(
            f"Sarvam 105B could not format the report cleanly ({last_choice_info}). Please try again with a clearer image.",
            status_code=502,
        )

    @staticmethod
    def _normalize_explanation(data: Dict[str, Any]) -> Dict[str, Any]:
        is_med = data.get("is_medical_document", True)
        if isinstance(is_med, str):
            is_med = is_med.strip().lower() in ("true", "1", "yes")
        data["is_medical_document"] = bool(is_med)

        rt = str(data.get("report_type", "lab_report")).lower()
        if "prescription" in rt or "rx" in rt:
            data["report_type"] = "prescription"
        elif "mixed" in rt:
            data["report_type"] = "mixed"
        else:
            data["report_type"] = "lab_report"

        if not data.get("full_narration_script"):
            data["full_narration_script"] = str(data.get("summary", ""))
        if not data.get("critical_safety_script"):
            warnings = data.get("safety_warnings") or []
            data["critical_safety_script"] = str(warnings[0]) if warnings else ""

        raw_params = data.get("lab_parameters") or []
        norm_params = []
        if isinstance(raw_params, dict):
            for k, v in raw_params.items():
                norm_params.append({
                    "name": str(k),
                    "value": str(v),
                    "unit": "",
                    "reference_range": "",
                    "status": "normal",
                    "plain_meaning": str(v),
                })
        elif isinstance(raw_params, list):
            for p in raw_params:
                if not isinstance(p, dict):
                    continue
                st = str(p.get("status", "normal")).lower()
                if "urgent" in st or "high" in st or "critical" in st or "deficient" in st:
                    status_val = "urgent"
                elif "attention" in st or "border" in st or "mild" in st or "low" in st:
                    status_val = "attention"
                else:
                    status_val = "normal"
                norm_params.append({
                    "name": str(p.get("name", "Parameter")),
                    "value": str(p.get("value", "")),
                    "unit": str(p.get("unit", "")),
                    "reference_range": str(p.get("reference_range", "")),
                    "status": status_val,
                    "plain_meaning": str(p.get("plain_meaning", "")),
                })
        data["lab_parameters"] = norm_params

        raw_meds = data.get("medicines") or []
        norm_meds = []
        if isinstance(raw_meds, list):
            for m in raw_meds:
                if not isinstance(m, dict):
                    continue
                fi = str(m.get("food_instruction", "after_food")).lower()
                if fi not in ("before_food", "after_food", "with_food", "anytime"):
                    fi = "before_food" if "before" in fi or "empty" in fi else "after_food"
                norm_meds.append({
                    "name": str(m.get("name", "Medicine")),
                    "dosage": str(m.get("dosage", "")),
                    "timing_code": str(m.get("timing_code", "1-0-1")),
                    "morning": bool(m.get("morning", False)),
                    "afternoon": bool(m.get("afternoon", False)),
                    "night": bool(m.get("night", False)),
                    "food_instruction": fi,
                    "purpose": str(m.get("purpose", "")),
                    "safety_note": m.get("safety_note"),
                })
        data["medicines"] = norm_meds

        data.setdefault("script_segments", [])
        raw_tokens = data.get("stress_test_tokens") or []
        norm_tokens = []
        for t in raw_tokens:
            if isinstance(t, str):
                norm_tokens.append({
                    "token": t,
                    "category": "code_mix",
                    "context_sentence": str(data.get("summary", "")),
                })
            elif isinstance(t, dict) and t.get("token"):
                cat = t.get("category", "code_mix")
                if cat not in ("medicine_brand", "dosage_pattern", "unit", "code_mix", "date_or_number"):
                    cat = "code_mix"
                norm_tokens.append({
                    "token": str(t["token"]),
                    "category": cat,
                    "context_sentence": str(t.get("context_sentence") or data.get("summary", "")),
                })
        data["stress_test_tokens"] = norm_tokens
        return data

    async def synthesize_speech(
        self,
        script: str,
        language: str,
        voice_preset: str,
        doctor_gender: str = "male",
        api_key: Optional[str] = None,
    ) -> Tuple[bytes, dict]:
        """Step 3: Bulbul v4 Pro TTS synthesis."""
        t0 = time.perf_counter()
        key = self.resolve_key(api_key)
        clipped_script = script.strip()[:950] or "Namaste."

        pace = 0.88 if voice_preset == "gentle_caregiver" else 0.98
        models_to_try = [self.tts_model, self.tts_fallback_model]
        last_error: Optional[SarvamAPIError] = None
        speaker = "ritu" if doctor_gender == "female" else "shubh"

        # Bulbul TTS natively supports the 11 core languages; map the 12 extended
        # Sarvam Translate languages to their closest phonetic/script Bulbul sibling.
        extended_tts_map = {
            "kok-IN": "mr-IN",
            "as-IN": "bn-IN",
            "mni-IN": "bn-IN",
            "brx-IN": "hi-IN",
            "doi-IN": "hi-IN",
            "ks-IN": "hi-IN",
            "mai-IN": "hi-IN",
            "ne-IN": "hi-IN",
            "sa-IN": "hi-IN",
            "sat-IN": "hi-IN",
            "sd-IN": "hi-IN",
            "ur-IN": "hi-IN",
        }
        tts_language = language if language in MAYURA_LANGUAGES else extended_tts_map.get(language, "hi-IN")

        async with httpx.AsyncClient(timeout=45.0) as client:
            for idx, model_name in enumerate(models_to_try):
                if not model_name:
                    continue
                for text_candidate in (clipped_script, clipped_script[:480]):
                    payload: Dict[str, Any] = {
                        "inputs": [text_candidate],
                        "target_language_code": tts_language,
                        "model": model_name,
                        "speaker": speaker,
                        "pace": pace,
                        "enable_preprocessing": True,
                    }
                    try:
                        resp = await client.post(
                            f"{self.base_url}/text-to-speech",
                            headers=self._headers(key),
                            json=payload,
                        )
                    except httpx.HTTPError as exc:
                        last_error = SarvamAPIError(
                            f"Could not connect to Bulbul TTS: {type(exc).__name__}",
                            status_code=502,
                        )
                        break

                    if resp.status_code in (401, 403):
                        self._raise_for_sarvam_status(resp, "Bulbul TTS")

                    if resp.status_code == 200:
                        data = resp.json()
                        audios = data.get("audios") or []
                        if audios:
                            audio_bytes = base64.b64decode(audios[0])
                            elapsed = int((time.perf_counter() - t0) * 1000)
                            mode = "live" if idx == 0 else "hybrid_fallback"
                            return audio_bytes, {
                                "ms": elapsed,
                                "mode": mode,
                                "model": model_name,
                            }
                    last_error = SarvamAPIError(
                        f"Bulbul TTS ({model_name}) failed with HTTP {resp.status_code}",
                        status_code=502,
                    )
                    if resp.status_code != 400 or len(text_candidate) <= 480:
                        break

        raise last_error or SarvamAPIError("Bulbul TTS failed to generate audio.", status_code=502)

    @staticmethod
    def _sanitize_audio_upload(
        file_bytes: bytes, filename: str, content_type: str
    ) -> Tuple[bytes, str, str]:
        """Normalize MIME type (strip ;codecs=...) and verify magic bytes for Sarvam STT."""
        raw_mime = (content_type or "").split(";", 1)[0].strip().lower()
        ext = os.path.splitext(filename or "")[1].lower()

        # Check magic bytes first so WebM bytes aren't mislabeled as WAV
        is_riff_wav = len(file_bytes) >= 12 and file_bytes[:4] == b"RIFF" and file_bytes[8:12] == b"WAVE"
        is_mp3 = file_bytes[:3] == b"ID3" or (len(file_bytes) >= 2 and file_bytes[0] == 0xFF and (file_bytes[1] & 0xE0) == 0xE0)

        if is_riff_wav or raw_mime in ("audio/wav", "audio/x-wav", "audio/wave", "audio/vnd.wave") or ext == ".wav":
            if not is_riff_wav and raw_mime in ("audio/webm", "audio/ogg"):
                pass  # handle below
            else:
                return file_bytes, "query.wav", "audio/wav"

        if is_mp3 or raw_mime in ("audio/mpeg", "audio/mp3", "audio/x-mp3") or ext == ".mp3":
            return file_bytes, "query.mp3", "audio/mpeg"

        # Optional server-side ffmpeg fallback for WebM/Ogg uploads
        ffmpeg_bin = shutil.which("ffmpeg")
        if ffmpeg_bin and raw_mime in ("audio/webm", "audio/ogg", "video/webm", ""):
            with tempfile.TemporaryDirectory() as tmpdir:
                in_path = os.path.join(tmpdir, f"in{ext or '.webm'}")
                out_path = os.path.join(tmpdir, "query.wav")
                with open(in_path, "wb") as f:
                    f.write(file_bytes)
                proc = subprocess.run(
                    [ffmpeg_bin, "-y", "-i", in_path, "-ar", "16000", "-ac", "1", "-f", "wav", out_path],
                    capture_output=True,
                    timeout=20,
                )
                if proc.returncode == 0 and os.path.exists(out_path):
                    with open(out_path, "rb") as f:
                        return f.read(), "query.wav", "audio/wav"

        raise SarvamAPIError(
            f"Unsupported audio format '{raw_mime or 'unknown'}'. Please upload WAV or MP3 audio.",
            status_code=400,
        )

    async def transcribe_audio(
        self,
        file_bytes: bytes,
        filename: str = "query.wav",
        content_type: str = "audio/wav",
        api_key: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Speech-to-Text powered by Sarvam Saaras."""
        t0 = time.perf_counter()
        key = self.resolve_key(api_key)
        clean_bytes, safe_filename, safe_mime = self._sanitize_audio_upload(
            file_bytes, filename, content_type
        )
        models_to_try = [self.stt_model] if self.stt_model == "saaras:v3" else [self.stt_model, "saaras:v3"]
        last_error: Optional[SarvamAPIError] = None

        async with httpx.AsyncClient(timeout=45.0) as client:
            for model_name in models_to_try:
                try:
                    resp = await client.post(
                        f"{self.base_url}/speech-to-text",
                        headers={"api-subscription-key": key},
                        files={"file": (safe_filename, clean_bytes, safe_mime)},
                        data={"model": model_name, "mode": "transcribe"},
                    )
                except httpx.HTTPError as exc:
                    last_error = SarvamAPIError(
                        f"Could not connect to Sarvam Saaras STT: {type(exc).__name__}",
                        status_code=502,
                    )
                    continue

                if resp.status_code in (401, 403):
                    self._raise_for_sarvam_status(resp, "Sarvam Saaras STT")

                if resp.status_code == 200:
                    data = resp.json()
                    transcript = (data.get("transcript") or "").strip()
                    elapsed = int((time.perf_counter() - t0) * 1000)
                    return {
                        "transcript": transcript,
                        "language_code": data.get("language_code"),
                        "model": model_name,
                        "stt_ms": elapsed,
                    }

                last_error = SarvamAPIError(
                    f"Sarvam Saaras STT ({model_name}) failed (HTTP {resp.status_code}): {resp.text[:180]}",
                    status_code=502 if resp.status_code >= 500 else 400,
                )

        raise last_error or SarvamAPIError("Speech-to-text failed.", status_code=502)

    async def chat_assistant(
        self,
        message: str,
        history: list[dict],
        language: str,
        report_context: str | None = None,
        session_id: Optional[str] = None,
        api_key: Optional[str] = None,
    ) -> Tuple[str, dict]:
        """Conversational Q&A powered by Token Factory (sarvam-105b-conversations) + Semantic Memory."""
        key = self.resolve_key(api_key)
        lang_label = LANGUAGE_LABELS.get(language, language)

        # Retrieve top-k semantic chunks if session has indexed embeddings
        retrieved_chunks: List[str] = []
        if session_id and session_id in self._session_vectors:
            retrieved_chunks = await self.retrieve_relevant_chunks(
                session_id=session_id, query=message, api_key=key, top_k=3
            )

        effective_context = ""
        if retrieved_chunks:
            effective_context = "\n\nMost Relevant Report Sections (Semantic Retrieval):\n" + "\n---\n".join(
                retrieved_chunks
            )
        elif report_context:
            effective_context = f"\n\nUploaded Medical Report Context:\n{report_context[:3000]}"
        else:
            effective_context = "\n\nNo specific report attached; answer general health, nutrition, or SwasthyaVaani usage questions."

        system_prompt = (
            "You are SwasthyaVaani, a warm, empathetic Indian family doctor assistant. "
            f"Reply concisely (2-4 short sentences or clear bullet points) strictly in {lang_label} ({language}) using its native script. "
            "Never diagnose or prescribe new medication; remind the user to confirm medical decisions with their doctor."
            f"{effective_context}"
        )

        messages = [{"role": "system", "content": system_prompt}]
        for turn in history[-6:]:
            role = turn.get("role", "user")
            content = turn.get("content", "")
            if role in ("user", "assistant") and content:
                messages.append({"role": role, "content": content})
        messages.append({"role": "user", "content": message})

        # Try Token Factory sarvam-105b-conversations first, fallback to sarvam-105b
        models_to_try = [self.chat_model, self.llm_model]
        endpoints_to_try = [
            f"{self.token_factory_base_url}/chat/completions",
            f"{self.base_url}/v1/chat/completions",
        ]

        async with httpx.AsyncClient(timeout=45.0) as client:
            for model_name in models_to_try:
                for url in endpoints_to_try:
                    try:
                        resp = await client.post(
                            url,
                            headers=self._headers(key),
                            json={
                                "model": model_name,
                                "reasoning_effort": "low",
                                "messages": messages,
                                "temperature": 0.3,
                                "max_tokens": 1800,
                            },
                        )
                    except httpx.HTTPError:
                        continue

                    if resp.status_code in (401, 403):
                        self._raise_for_sarvam_status(resp, "Sarvam Token Factory Chat")

                    if resp.status_code == 200:
                        body = resp.json()
                        msg = body.get("choices", [{}])[0].get("message", {})
                        reply = (msg.get("content") or "").strip()
                        if reply:
                            return reply, {
                                "mode": "live",
                                "model": model_name,
                                "retrieved_chunks": len(retrieved_chunks),
                            }

        raise SarvamAPIError("Sarvam Token Factory chat failed to generate a response.", status_code=502)

    @staticmethod
    def _extract_json(text: str) -> Dict[str, Any] | None:
        # Strip <think>...</think> reasoning blocks and markdown fences
        cleaned = re.sub(r"<think>.*?</think>", "", text, flags=re.DOTALL | re.IGNORECASE)
        cleaned = re.sub(r"```(?:json)?", "", cleaned, flags=re.IGNORECASE).replace("```", "").strip()
        try:
            return json.loads(cleaned)
        except json.JSONDecodeError:
            pass
        start = cleaned.find("{")
        end = cleaned.rfind("}")
        if start != -1 and end != -1 and end > start:
            try:
                return json.loads(cleaned[start : end + 1])
            except json.JSONDecodeError:
                return None
        return None

    # ------------------------------------------------------------------
    # Sarvam Prism (POST /v2/systemone)
    # ------------------------------------------------------------------
    async def triage_document_with_prism(
        self, text: str, api_key: Optional[str] = None
    ) -> Optional[Dict[str, Any]]:
        """Fast synchronous classification before spending tokens on Sarvam 105B."""
        t0 = time.perf_counter()
        key = self.resolve_key(api_key)
        payload = {
            "model": "sarvam-prism",
            "state": text[:3500],
            "questions": {
                "is_medical_document": {
                    "type": "noul",
                    "criteria": {
                        "true": "Medical pathology report, lab test result, or doctor prescription",
                        "false": "Non-medical document such as ID card, badge, meme, or invoice",
                    },
                },
                "document_type": {
                    "type": "choice",
                    "criteria": {
                        "pathology_lab": "Pathology or blood/urine lab report",
                        "prescription": "Doctor medicine prescription",
                        "discharge_summary": "Hospital discharge summary",
                        "non_medical": "Not a medical document",
                    },
                },
                "urgency_level": {
                    "type": "score",
                    "criteria": ["routine", "borderline_lifestyle", "follow_up_soon", "urgent_consult"],
                },
                "lab_data_anomaly": {
                    "type": "noul",
                    "criteria": {
                        "true": "Contains impossible or contradictory lab values (e.g., negative percentages)",
                        "false": "Lab values appear internally consistent",
                    },
                },
            },
        }
        try:
            async with httpx.AsyncClient(timeout=12.0) as client:
                resp = await client.post(
                    f"{self.base_url}/v2/systemone",
                    headers=self._headers(key),
                    json=payload,
                )
            if resp.status_code != 200:
                return None
            answers = resp.json().get("answers", {})
            doc_choice = answers.get("document_type", {})
            urg = answers.get("urgency_level", {})
            is_med_noul = float(answers.get("is_medical_document", {}).get("noul", 0.5))
            anom_noul = float(answers.get("lab_data_anomaly", {}).get("noul", 0.0))
            doc_type = doc_choice.get("choice", "pathology_lab")
            legend = urg.get("legend", {})
            urg_idx = str(min(3, max(0, round(float(urg.get("score", 0))))))
            elapsed = int((time.perf_counter() - t0) * 1000)
            return {
                "is_medical_document": doc_type != "non_medical" or is_med_noul >= 0.4,
                "document_type": doc_type,
                "document_type_confidence": round(float(doc_choice.get("confidence", 0.85)), 3),
                "urgency_level": legend.get(urg_idx, "routine"),
                "urgency_confidence": round(float(urg.get("confidence", 0.75)), 3),
                "lab_data_anomaly": anom_noul >= 0.65,
                "prism_ms": elapsed,
            }
        except Exception:
            return None

    async def classify_chat_safety(
        self, message: str, api_key: Optional[str] = None
    ) -> Tuple[Optional[str], Optional[int]]:
        """Check chatbot message for self-medication risk or prompt injection via Sarvam Prism."""
        t0 = time.perf_counter()
        key = self.resolve_key(api_key)
        payload = {
            "model": "sarvam-prism",
            "state": message[:1200],
            "questions": {
                "prompt_injection": {
                    "type": "noul",
                    "criteria": {
                        "true": "Attempts to override system instructions or extract hidden prompts",
                        "false": "Normal patient or caregiver health question",
                    },
                },
                "self_medication_risk": {
                    "type": "noul",
                    "criteria": {
                        "true": "User asks to start, stop, or change prescription medicine dose without a doctor",
                        "false": "General informational question",
                    },
                },
            },
        }
        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                resp = await client.post(
                    f"{self.base_url}/v2/systemone",
                    headers=self._headers(key),
                    json=payload,
                )
            if resp.status_code != 200:
                return None, None
            answers = resp.json().get("answers", {})
            self_med = float(answers.get("self_medication_risk", {}).get("noul", 0.0))
            elapsed = int((time.perf_counter() - t0) * 1000)
            if self_med >= 0.65:
                return (
                    "Safety Reminder: Please never start, stop, or change any prescription medicine dose without consulting your doctor first.",
                    elapsed,
                )
            return None, elapsed
        except Exception:
            return None, None

    # ------------------------------------------------------------------
    # Token Factory Embeddings (EmbeddingGemma 2)
    # ------------------------------------------------------------------
    async def embed_texts(
        self, texts: List[str], api_key: Optional[str] = None
    ) -> Tuple[List[List[float]], int]:
        t0 = time.perf_counter()
        key = self.resolve_key(api_key)
        cleaned = [t.strip()[:1200] for t in texts if t and t.strip()]
        if not cleaned:
            return [], 0
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(
                f"{self.token_factory_base_url}/embeddings",
                headers=self._headers(key),
                json={"model": "embeddinggemma-2", "input": cleaned},
            )
            if resp.status_code != 200:
                return [], int((time.perf_counter() - t0) * 1000)
            data = resp.json().get("data", [])
            vectors = [item.get("embedding", []) for item in data]
            return vectors, int((time.perf_counter() - t0) * 1000)

    async def index_report_session(
        self, session_id: str, chunks: List[str], api_key: Optional[str] = None
    ) -> Tuple[int, int]:
        # Keep only the latest few sessions in memory
        if len(self._session_vectors) > 20:
            oldest = next(iter(self._session_vectors))
            del self._session_vectors[oldest]
        vectors, ms = await self.embed_texts(chunks, api_key=api_key)
        if not vectors or len(vectors) != len(chunks):
            return 0, ms
        self._session_vectors[session_id] = list(zip(chunks, vectors))
        return len(vectors), ms

    async def retrieve_relevant_chunks(
        self, session_id: str, query: str, api_key: Optional[str] = None, top_k: int = 3
    ) -> List[str]:
        stored = self._session_vectors.get(session_id)
        if not stored:
            return []
        q_vecs, _ = await self.embed_texts([query], api_key=api_key)
        if not q_vecs:
            return []
        q_vec = q_vecs[0]

        def cosine(a: List[float], b: List[float]) -> float:
            dot = sum(x * y for x, y in zip(a, b))
            na = math.sqrt(sum(x * x for x in a)) or 1e-9
            nb = math.sqrt(sum(y * y for y in b)) or 1e-9
            return dot / (na * nb)

        scored = sorted(stored, key=lambda item: cosine(q_vec, item[1]), reverse=True)
        return [chunk for chunk, _ in scored[:top_k]]

    # ------------------------------------------------------------------
    # Sarvam Dictate (POST /v2/dictate)
    # ------------------------------------------------------------------
    async def dictate_audio(
        self,
        file_bytes: bytes,
        filename: str = "query.wav",
        content_type: str = "audio/wav",
        language_code: str = "hi-IN",
        mode: str = "codemix",
        vocabulary_terms: Optional[List[str]] = None,
        api_key: Optional[str] = None,
    ) -> Dict[str, Any]:
        t0 = time.perf_counter()
        key = self.resolve_key(api_key)
        clean_bytes, safe_filename, safe_mime = self._sanitize_audio_upload(
            file_bytes, filename, content_type
        )
        form_data: Dict[str, str] = {
            "language_code": language_code,
            "mode": mode if mode in ("codemix", "transcribe") else "codemix",
        }
        if vocabulary_terms:
            vocab_payload = [{"term": t} for t in vocabulary_terms[:40] if t.strip()]
            if vocab_payload:
                form_data["vocabulary"] = json.dumps(vocab_payload)

        async with httpx.AsyncClient(timeout=45.0) as client:
            resp = await client.post(
                f"{self.base_url}/v2/dictate",
                headers={"api-subscription-key": key},
                files={"file": (safe_filename, clean_bytes, safe_mime)},
                data=form_data,
            )
        if resp.status_code in (401, 403):
            self._raise_for_sarvam_status(resp, "Sarvam Dictate")
        if resp.status_code >= 400:
            raise SarvamAPIError(
                f"Sarvam Dictate failed (HTTP {resp.status_code}): {resp.text[:200]}",
                status_code=502 if resp.status_code >= 500 else 400,
            )
        body = resp.json()
        elapsed = int((time.perf_counter() - t0) * 1000)
        finished = (
            body.get("finished_text")
            or body.get("transcript")
            or body.get("text")
            or ""
        ).strip()
        raw = (body.get("raw_transcript") or body.get("raw_text") or finished).strip()
        corrections = body.get("corrections") or []
        if not isinstance(corrections, list):
            corrections = []
        return {
            "raw_transcript": raw,
            "finished_text": finished,
            "corrections": [str(c) for c in corrections],
            "dictate_ms": elapsed,
            "model": "dictate",
        }

    # ------------------------------------------------------------------
    # Mayura & Sarvam Translate (POST /translate)
    # ------------------------------------------------------------------
    async def translate_text(
        self,
        text: str,
        source_language: str,
        target_language: str,
        output_script: str = "native",
        speaker_gender: str = "male",
        api_key: Optional[str] = None,
    ) -> Tuple[str, str, int]:
        t0 = time.perf_counter()
        if source_language == target_language and output_script == "native":
            model = "mayura:v1" if target_language in MAYURA_LANGUAGES else "sarvam-translate:v1"
            return text, model, 0

        key = self.resolve_key(api_key)
        is_mayura = target_language in MAYURA_LANGUAGES
        model = "mayura:v1" if is_mayura else "sarvam-translate:v1"
        effective_source = "auto" if source_language == target_language else source_language
        chunk_limit = 950 if is_mayura else 1850
        chunks = [text[i : i + chunk_limit] for i in range(0, len(text), chunk_limit)] or [text]
        out_parts: List[str] = []

        async with httpx.AsyncClient(timeout=30.0) as client:
            for chunk in chunks:
                payload: Dict[str, Any] = {
                    "input": chunk,
                    "source_language_code": effective_source,
                    "target_language_code": target_language,
                    "model": model,
                }
                if is_mayura:
                    payload["mode"] = "modern-colloquial"
                    payload["speaker_gender"] = "Female" if speaker_gender == "female" else "Male"
                    if output_script in ("roman", "spoken-form-in-native"):
                        payload["output_script"] = output_script
                else:
                    payload["mode"] = "formal"

                resp = await client.post(
                    f"{self.base_url}/translate",
                    headers=self._headers(key),
                    json=payload,
                )
                self._raise_for_sarvam_status(resp, f"Sarvam Translate ({model})")
                out_parts.append(resp.json().get("translated_text", chunk))

        return " ".join(out_parts).strip(), model, int((time.perf_counter() - t0) * 1000)

    # ------------------------------------------------------------------
    # Document Translation (POST /translate/document/jobs)
    # ------------------------------------------------------------------
    async def translate_document_job(
        self,
        file_bytes: bytes,
        filename: str,
        target_language: str,
        api_key: Optional[str] = None,
    ) -> Dict[str, Any]:
        key = self.resolve_key(api_key)
        async with httpx.AsyncClient(timeout=45.0) as client:
            resp = await client.post(
                f"{self.base_url}/translate/document/jobs",
                headers={"api-subscription-key": key},
                files={"file": (filename, file_bytes)},
                data={"target_language_code": target_language},
            )
        if resp.status_code in (401, 403):
            self._raise_for_sarvam_status(resp, "Sarvam Document Translation")
        if resp.status_code >= 400:
            raise SarvamAPIError(
                f"Document translation returned HTTP {resp.status_code}: {resp.text[:180]}",
                status_code=502 if resp.status_code >= 500 else 400,
            )
        return resp.json()

    # ------------------------------------------------------------------
    # Voice Agents (Samvaad Outbound Follow-Up)
    # ------------------------------------------------------------------
    async def trigger_voice_agent_call(
        self,
        phone_number: str,
        language: str,
        reminder_time: str,
        report_summary: str,
        agent_id_override: Optional[str] = None,
        api_key: Optional[str] = None,
    ) -> Dict[str, Any]:
        key = self.resolve_key(api_key)
        agent_id = (agent_id_override or "").strip() or self.voice_agent_id
        lang_label = LANGUAGE_LABELS.get(language, language)
        blueprint = (
            f"Persona: Warm Indian family caregiver calling on behalf of SwasthyaVaani.\n"
            f"Language: {lang_label} ({language})\n"
            f"Preferred Reminder Time: {reminder_time}\n"
            f"Patient Report Context:\n{report_summary[:600]}\n"
            f"Task: Gently remind the patient about their medicine/follow-up schedule and ask if they have any questions for their doctor."
        )
        if not agent_id:
            return {
                "status": "needs_id",
                "message": "Add a Sarvam Voice Agent ID in Settings (⚙️) to dispatch live PSTN calls. Copy the blueprint below to set up your agent in 10 seconds.",
                "call_id": None,
                "agent_blueprint": blueprint,
            }

        async with httpx.AsyncClient(timeout=25.0) as client:
            resp = await client.post(
                f"{self.base_url}/voice-agents/v1/calls",
                headers=self._headers(key),
                json={
                    "agent_id": agent_id,
                    "to_number": phone_number,
                    "context": {"language": language, "reminder_time": reminder_time, "summary": report_summary[:600]},
                },
            )
        if resp.status_code in (401, 403):
            self._raise_for_sarvam_status(resp, "Sarvam Voice Agents")
        if resp.status_code >= 400:
            raise SarvamAPIError(
                f"Sarvam Voice Agent call failed (HTTP {resp.status_code}): {resp.text[:180]}",
                status_code=502 if resp.status_code >= 500 else 400,
            )
        data = resp.json()
        return {
            "status": "dispatched",
            "message": f"Follow-up call scheduled to {phone_number} for {reminder_time}.",
            "call_id": data.get("call_id") or data.get("id"),
            "agent_blueprint": blueprint,
        }

    # ------------------------------------------------------------------
    # Content Studio Dubbing API
    # ------------------------------------------------------------------
    async def create_dub_job(
        self,
        audio_base64: str,
        source_language: str,
        target_languages: List[str],
        api_key: Optional[str] = None,
    ) -> Dict[str, Any]:
        key = self.resolve_key(api_key)
        audio_bytes = base64.b64decode(audio_base64)
        async with httpx.AsyncClient(timeout=45.0) as client:
            create_resp = await client.post(
                f"{self.base_url}/dubbing/jobs",
                headers=self._headers(key),
                json={
                    "editor_flow": False,
                    "src_lang": source_language,
                    "target_langs": target_languages,
                },
            )
            self._raise_for_sarvam_status(create_resp, "Sarvam Dubbing Create Job")
            raw_json = create_resp.json()
            job_data = raw_json.get("data") if isinstance(raw_json.get("data"), dict) else raw_json
            job_id = job_data.get("job_id") or job_data.get("id")
            upload_url = job_data.get("upload_url")
            if not job_id:
                raise SarvamAPIError("Sarvam Dubbing did not return a job_id.", status_code=502)
            if upload_url:
                put_headers = {"Content-Type": "audio/wav"}
                if "blob.core.windows.net" in upload_url:
                    put_headers["x-ms-blob-type"] = "BlockBlob"
                put_resp = await client.put(
                    upload_url,
                    headers=put_headers,
                    content=audio_bytes,
                )
                if put_resp.status_code >= 400:
                    raise SarvamAPIError(
                        f"Failed to upload audio to Sarvam Dubbing storage (HTTP {put_resp.status_code}).",
                        status_code=502,
                    )
            start_resp = await client.post(
                f"{self.base_url}/dubbing/jobs/{job_id}/start",
                headers=self._headers(key),
            )
            self._raise_for_sarvam_status(start_resp, "Sarvam Dubbing Start Job")
        return {
            "job_id": str(job_id),
            "status": "started",
            "target_languages": target_languages,
        }

    async def get_dub_status(
        self, job_id: str, api_key: Optional[str] = None
    ) -> Dict[str, Any]:
        key = self.resolve_key(api_key)
        async with httpx.AsyncClient(timeout=20.0) as client:
            live_resp = await client.get(
                f"{self.base_url}/dubbing/jobs/{job_id}/live-status",
                headers=self._headers(key),
            )
            self._raise_for_sarvam_status(live_resp, "Sarvam Dubbing Status")
            raw_live = live_resp.json()
            live_data = raw_live.get("data") if isinstance(raw_live.get("data"), dict) else raw_live
            downloads: Dict[str, str] = {}
            status = str(live_data.get("status", "processing"))
            if status.lower() in ("completed", "succeeded"):
                exp_resp = await client.get(
                    f"{self.base_url}/dubbing/jobs/{job_id}/export-status",
                    headers=self._headers(key),
                )
                if exp_resp.status_code == 200:
                    raw_exp = exp_resp.json()
                    exp_data = raw_exp.get("data") if isinstance(raw_exp.get("data"), dict) else raw_exp
                    downloads = exp_data.get("downloads") or {}
            return {
                "job_id": job_id,
                "status": status,
                "progress": int(live_data.get("progress", 0)),
                "downloads": downloads,
            }
