from __future__ import annotations

import base64
import json
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, File, Form, Header, HTTPException, UploadFile
from fastapi.responses import Response

from data.samples import LANGUAGE_LABELS, SAMPLE_RAW_TEXTS, SAMPLES_META
from models.schemas import (
    AnalyzeResponse,
    ChatRequest,
    ChatResponse,
    DictateResponse,
    DoctorGender,
    DubbingJobRequest,
    DubbingJobResponse,
    DubbingStatusResponse,
    FeedbackExportRequest,
    LanguageCode,
    PrismTriageResult,
    ReplayRequest,
    ReplayResponse,
    SampleMetadata,
    STTResponse,
    TelemetryMetrics,
    TranslateTextRequest,
    TranslateTextResponse,
    VoiceAgentCallRequest,
    VoiceAgentCallResponse,
    VoicePreset,
)
from services.sarvam_client import SarvamAPIError, SarvamClient

router = APIRouter(prefix="/api", tags=["swasthyavaani"])
sarvam_client = SarvamClient()


@router.get("/samples", response_model=List[SampleMetadata])
async def list_samples() -> List[SampleMetadata]:
    """Return metadata for the 3 built-in Indian medical sample reports."""
    return [SampleMetadata(**item) for item in SAMPLES_META]


@router.post("/analyze", response_model=AnalyzeResponse)
async def analyze_document(
    language: LanguageCode = Form("hi-IN"),
    voice_preset: VoicePreset = Form("warm_doctor"),
    doctor_gender: DoctorGender = Form("male"),
    sample_id: Optional[str] = Form(None),
    raw_text_override: Optional[str] = Form(None),
    file: Optional[UploadFile] = File(None),
    x_sarvam_api_key: Optional[str] = Header(default=None),
) -> AnalyzeResponse:
    """Run the Sarvam pipeline: Document AI -> Prism Triage -> Sarvam 105B -> Token Factory Embeddings -> Bulbul TTS."""
    if not sample_id and not file and not raw_text_override:
        raise HTTPException(
            status_code=400,
            detail="Please upload a medical report or prescription.",
        )

    session_id = str(uuid.uuid4())

    try:
        # Step 1: Extract text (cached on language switch, sample, or uploaded file via Document AI)
        if raw_text_override:
            raw_text = raw_text_override
            doc_meta = {"ms": 15, "mode": "live", "model": "cached-extraction"}
        elif sample_id:
            if sample_id not in SAMPLE_RAW_TEXTS:
                raise HTTPException(status_code=404, detail=f"Unknown sample_id: {sample_id}")
            raw_text = SAMPLE_RAW_TEXTS[sample_id]
            doc_meta = {"ms": 120, "mode": "live", "model": "sample-corpus"}
        else:
            assert file is not None
            file_bytes = await file.read()
            if not file_bytes:
                raise HTTPException(status_code=400, detail="Uploaded file is empty.")
            raw_text, doc_meta = await sarvam_client.extract_document(
                file_bytes, file.filename or "report.png", api_key=x_sarvam_api_key
            )

        # Step 1.5: Sarvam Prism fast triage BEFORE Sarvam 105B
        prism_raw = await sarvam_client.triage_document_with_prism(
            raw_text, api_key=x_sarvam_api_key
        )
        prism_triage = PrismTriageResult(**prism_raw) if prism_raw else None
        prism_ms = prism_triage.prism_ms if prism_triage else None

        # Step 2: Simplify & generate expressive script via Sarvam 105B
        # (If Prism flagged an anomaly, append hint so 105B highlights it)
        llm_input = raw_text
        if prism_triage and prism_triage.lab_data_anomaly:
            llm_input += "\n\n[Prism Triage Note: Potential lab data anomaly or contradiction detected—highlight clearly if present.]"

        structured, llm_meta = await sarvam_client.simplify_medical_text(
            raw_text=llm_input,
            language=language,
            voice_preset=voice_preset,
            api_key=x_sarvam_api_key,
        )

        # If Prism determined non_medical with high confidence, enforce guardrail
        if prism_triage and prism_triage.document_type == "non_medical" and not prism_triage.is_medical_document:
            structured["is_medical_document"] = False

        # Step 2.5: Index report chunks via Token Factory (EmbeddingGemma 2)
        chunks: List[str] = [structured.get("summary", "")]
        for p in structured.get("lab_parameters") or []:
            chunks.append(
                f"{p.get('name')}: {p.get('value')} {p.get('unit')} (Ref: {p.get('reference_range')}, Status: {p.get('status')}) - {p.get('plain_meaning')}"
            )
        for m in structured.get("medicines") or []:
            chunks.append(
                f"Medicine {m.get('name')} {m.get('dosage')} ({m.get('timing_code')}, {m.get('food_instruction')}) - {m.get('purpose')}"
            )
        for w in structured.get("safety_warnings") or []:
            chunks.append(f"Safety Warning: {w}")

        embeddings_indexed, embed_ms = await sarvam_client.index_report_session(
            session_id=session_id,
            chunks=[c for c in chunks if c.strip()],
            api_key=x_sarvam_api_key,
        )

        # Build vocabulary terms for Dictate
        vocab_terms: List[str] = []
        for p in structured.get("lab_parameters") or []:
            if p.get("name"):
                vocab_terms.append(str(p["name"]))
        for m in structured.get("medicines") or []:
            if m.get("name"):
                vocab_terms.append(str(m["name"]))

        # Step 3: Synthesize full audio + critical safety clip via Bulbul TTS
        full_script = structured.get("full_narration_script", structured.get("summary", ""))
        critical_script = structured.get("critical_safety_script", "")

        audio_bytes, tts_meta = await sarvam_client.synthesize_speech(
            script=full_script,
            language=language,
            voice_preset=voice_preset,
            doctor_gender=doctor_gender,
            api_key=x_sarvam_api_key,
        )

        critical_audio_b64: Optional[str] = None
        if critical_script:
            crit_bytes, _ = await sarvam_client.synthesize_speech(
                script=critical_script,
                language=language,
                voice_preset=voice_preset,
                doctor_gender=doctor_gender,
                api_key=x_sarvam_api_key,
            )
            critical_audio_b64 = base64.b64encode(crit_bytes).decode("ascii")
    except SarvamAPIError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    total_ms = doc_meta["ms"] + (prism_ms or 0) + llm_meta["ms"] + (embed_ms or 0) + tts_meta["ms"]

    telemetry = TelemetryMetrics(
        doc_ai_ms=doc_meta["ms"],
        llm_ms=llm_meta["ms"],
        tts_ms=tts_meta["ms"],
        prism_ms=prism_ms,
        embed_ms=embed_ms,
        total_ms=total_ms,
        mode="live" if tts_meta["mode"] == "live" else "hybrid_fallback",
        model_versions={
            "document_ai": doc_meta["model"],
            "prism": "sarvam-prism" if prism_triage else "skipped",
            "llm": llm_meta["model"],
            "embeddings": "embeddinggemma-2" if embeddings_indexed else "skipped",
            "tts": tts_meta["model"],
        },
        char_count=len(full_script),
        notes=tts_meta.get("note"),
    )

    return AnalyzeResponse(
        session_id=session_id,
        is_medical_document=structured.get("is_medical_document", True),
        report_type=structured.get("report_type", "lab_report"),
        language=language,
        language_label=LANGUAGE_LABELS.get(language, language),
        voice_preset=voice_preset,
        raw_extracted_text=raw_text,
        summary=structured.get("summary", ""),
        lab_parameters=structured.get("lab_parameters", []),
        medicines=structured.get("medicines", []),
        safety_warnings=structured.get("safety_warnings", []),
        doctor_questions=structured.get("doctor_questions", []),
        script_segments=structured.get("script_segments", []),
        full_narration_script=full_script,
        critical_safety_script=critical_script,
        audio_base64=base64.b64encode(audio_bytes).decode("ascii"),
        audio_mime_type="audio/wav",
        critical_audio_base64=critical_audio_b64,
        stress_test_tokens=structured.get("stress_test_tokens", []),
        prism_triage=prism_triage,
        embeddings_indexed=embeddings_indexed,
        vocabulary_terms=vocab_terms,
        telemetry=telemetry,
    )


@router.post("/tts/replay", response_model=ReplayResponse)
async def replay_tts_segment(
    req: ReplayRequest,
    x_sarvam_api_key: Optional[str] = Header(default=None),
) -> ReplayResponse:
    """Re-synthesize a specific segment or stress-test phrase with Bulbul TTS."""
    if not req.text.strip():
        raise HTTPException(status_code=400, detail="Text for TTS replay cannot be empty.")

    try:
        audio_bytes, tts_meta = await sarvam_client.synthesize_speech(
            script=req.text,
            language=req.language,
            voice_preset=req.voice_preset,
            doctor_gender=req.doctor_gender,
            api_key=x_sarvam_api_key,
        )
    except SarvamAPIError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
    return ReplayResponse(
        audio_base64=base64.b64encode(audio_bytes).decode("ascii"),
        audio_mime_type="audio/wav",
        tts_ms=tts_meta["ms"],
        mode=tts_meta["mode"],
        model_used=tts_meta["model"],
        notes=tts_meta.get("note"),
    )


@router.post("/stt", response_model=STTResponse)
async def speech_to_text(
    file: UploadFile = File(...),
    x_sarvam_api_key: Optional[str] = Header(default=None),
) -> STTResponse:
    """Transcribe voice input using Sarvam Saaras v4."""
    audio_bytes = await file.read()
    if not audio_bytes:
        raise HTTPException(status_code=400, detail="Recorded audio file is empty.")

    try:
        res = await sarvam_client.transcribe_audio(
            file_bytes=audio_bytes,
            filename=file.filename or "query.wav",
            content_type=file.content_type or "audio/wav",
            api_key=x_sarvam_api_key,
        )
    except SarvamAPIError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    return STTResponse(
        transcript=res["transcript"],
        language_code=res.get("language_code"),
        model=res.get("model", "saaras:v4"),
        stt_ms=res.get("stt_ms", 0),
    )


@router.post("/dictate", response_model=DictateResponse)
async def dictate_medical_notes(
    file: UploadFile = File(...),
    language_code: LanguageCode = Form("hi-IN"),
    mode: str = Form("codemix"),
    vocabulary_terms: Optional[str] = Form(None),
    x_sarvam_api_key: Optional[str] = Header(default=None),
) -> DictateResponse:
    """Vocabulary-aware medical dictation powered by Sarvam Dictate."""
    audio_bytes = await file.read()
    if not audio_bytes:
        raise HTTPException(status_code=400, detail="Recorded audio file is empty.")

    terms: List[str] = []
    if vocabulary_terms:
        try:
            parsed = json.loads(vocabulary_terms)
            if isinstance(parsed, list):
                terms = [str(x) for x in parsed if x]
        except json.JSONDecodeError:
            terms = [t.strip() for t in vocabulary_terms.split(",") if t.strip()]

    try:
        res = await sarvam_client.dictate_audio(
            file_bytes=audio_bytes,
            filename=file.filename or "query.wav",
            content_type=file.content_type or "audio/wav",
            language_code=language_code,
            mode=mode,
            vocabulary_terms=terms,
            api_key=x_sarvam_api_key,
        )
    except SarvamAPIError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    return DictateResponse(**res)


@router.post("/translate", response_model=TranslateTextResponse)
async def translate_summary_text(
    req: TranslateTextRequest,
    x_sarvam_api_key: Optional[str] = Header(default=None),
) -> TranslateTextResponse:
    """Translate or transliterate text using Mayura v1 (10+EN) or Sarvam Translate v1 (remaining 12)."""
    if not req.text.strip():
        raise HTTPException(status_code=400, detail="Text to translate cannot be empty.")

    try:
        translated, model_used, ms = await sarvam_client.translate_text(
            text=req.text,
            source_language=req.source_language,
            target_language=req.target_language,
            output_script=req.output_script,
            speaker_gender=req.speaker_gender,
            api_key=x_sarvam_api_key,
        )
    except SarvamAPIError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    return TranslateTextResponse(
        translated_text=translated,
        model_used=model_used,
        output_script=req.output_script,
        translate_ms=ms,
    )


@router.post("/document/translate")
@router.post("/translate/document")
async def translate_uploaded_document(
    file: UploadFile = File(...),
    target_language: LanguageCode = Form("hi-IN"),
    x_sarvam_api_key: Optional[str] = Header(default=None),
) -> Dict[str, Any]:
    """Start a layout-preserving Document Translation job via Sarvam."""
    file_bytes = await file.read()
    if not file_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    try:
        return await sarvam_client.translate_document_job(
            file_bytes=file_bytes,
            filename=file.filename or "report.pdf",
            target_language=target_language,
            api_key=x_sarvam_api_key,
        )
    except SarvamAPIError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/chat", response_model=ChatResponse)
async def chat_with_assistant(
    req: ChatRequest,
    x_sarvam_api_key: Optional[str] = Header(default=None),
) -> ChatResponse:
    """Conversational Q&A powered by Token Factory (sarvam-105b-conversations) + Prism safety + Embeddings."""
    if not req.message.strip():
        raise HTTPException(status_code=400, detail="Chat message cannot be empty.")

    history_dicts = [m.model_dump() for m in req.history]
    try:
        safety_note, prism_ms = await sarvam_client.classify_chat_safety(
            req.message.strip(), api_key=x_sarvam_api_key
        )
        reply, meta = await sarvam_client.chat_assistant(
            message=req.message.strip(),
            history=history_dicts,
            language=req.language,
            report_context=req.report_context,
            session_id=req.session_id,
            api_key=x_sarvam_api_key,
        )
    except SarvamAPIError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    return ChatResponse(
        reply=reply,
        language=req.language,
        model=meta["model"],
        mode=meta["mode"],
        prism_safety_note=safety_note,
        retrieved_chunks=meta.get("retrieved_chunks", 0),
        prism_ms=prism_ms,
    )


@router.post("/voice-agent/call", response_model=VoiceAgentCallResponse)
async def trigger_follow_up_call(
    req: VoiceAgentCallRequest,
    x_sarvam_api_key: Optional[str] = Header(default=None),
    x_sarvam_voice_agent_id: Optional[str] = Header(default=None),
) -> VoiceAgentCallResponse:
    """Trigger an outbound Sarvam Voice Agent follow-up call or return an honest setup blueprint."""
    try:
        res = await sarvam_client.trigger_voice_agent_call(
            phone_number=req.phone_number,
            language=req.language,
            reminder_time=req.reminder_time,
            report_summary=req.report_summary,
            agent_id_override=req.agent_id_override or x_sarvam_voice_agent_id,
            api_key=x_sarvam_api_key,
        )
    except SarvamAPIError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    return VoiceAgentCallResponse(**res)


@router.post("/voice-agent/webhook")
async def voice_agent_webhook(payload: Dict[str, Any]) -> Dict[str, str]:
    """Webhook endpoint to receive Sarvam Voice Agent call completion/outcome events."""
    return {"status": "received", "event": str(payload.get("event", "call_update"))}


@router.post("/content-studio/dub", response_model=DubbingJobResponse)
async def create_family_dub_pack(
    req: DubbingJobRequest,
    x_sarvam_api_key: Optional[str] = Header(default=None),
) -> DubbingJobResponse:
    """Create a multi-language Content Studio Dubbing job for family audio sharing."""
    if not req.target_languages:
        raise HTTPException(status_code=400, detail="Select at least one target language.")
    try:
        res = await sarvam_client.create_dub_job(
            audio_base64=req.audio_base64,
            source_language=req.source_language,
            target_languages=req.target_languages,
            api_key=x_sarvam_api_key,
        )
    except SarvamAPIError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
    return DubbingJobResponse(**res)


@router.get("/content-studio/dub/{job_id}", response_model=DubbingStatusResponse)
async def poll_family_dub_pack(
    job_id: str,
    x_sarvam_api_key: Optional[str] = Header(default=None),
) -> DubbingStatusResponse:
    """Poll Content Studio Dubbing job progress & export URLs."""
    try:
        res = await sarvam_client.get_dub_status(job_id=job_id, api_key=x_sarvam_api_key)
    except SarvamAPIError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
    return DubbingStatusResponse(**res)


@router.post("/feedback/export")
async def export_feedback_report(req: FeedbackExportRequest) -> Response:
    """Generate a downloadable Markdown or JSON 11-Product Sarvam Ecosystem Beta Feedback Report."""
    timestamp = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")

    if req.format == "json":
        payload = {
            "generated_at": timestamp,
            "product": "SwasthyaVaani (11-Product Sarvam Ecosystem · Bulbul v4 Pro Beta Track)",
            "language": req.language,
            "voice_preset": req.voice_preset,
            "report_title": req.report_title,
            "telemetry": req.telemetry.model_dump(),
            "ecosystem_matrix": [e.model_dump() for e in req.ecosystem_matrix],
            "ratings": req.ratings.model_dump(),
            "issue_tags": req.issue_tags,
            "stress_test_tokens": [t.model_dump() for t in req.stress_test_tokens],
            "notes": req.notes,
        }
        return Response(
            content=json.dumps(payload, indent=2, ensure_ascii=False),
            media_type="application/json",
            headers={
                "Content-Disposition": 'attachment; filename="bulbul-v4-pro-beta-report.json"'
            },
        )

    tokens_md = "\n".join(
        f"- `{t.token}` (*{t.category}*) — Context: \"{t.context_sentence}\""
        for t in req.stress_test_tokens
    ) or "- None captured"

    matrix_md = "\n".join(
        f"| {e.name} | {e.role} | `{e.endpoint}` | **{e.status}** | {f'{e.latency_ms} ms' if e.latency_ms is not None else '—'} | {e.outcome} |"
        for e in req.ecosystem_matrix
    ) or "| — | — | — | — | — | — |"

    tags_md = ", ".join(f"`{tag}`" for tag in req.issue_tags) if req.issue_tags else "None flagged"

    md = f"""# 11-Product Sarvam Ecosystem Beta Report — SwasthyaVaani

**Generated:** {timestamp}  
**Document Tested:** {req.report_title}  
**Target Language:** {req.language}  
**Voice Preset:** {req.voice_preset}  

---

## 1. 11-Product Sarvam Ecosystem Telemetry Matrix
| Product | Role | Model / Endpoint | Status | Latency | Outcome |
|---|---|---|---|---:|---|
{matrix_md}

---

## 2. Core Pipeline Latency & Telemetry
| Stage | Latency (ms) | Model / Mode |
|---|---:|---|
| Sarvam Document AI | {req.telemetry.doc_ai_ms} ms | `{req.telemetry.model_versions.get('document_ai', 'N/A')}` |
| Sarvam Prism Triage | {f"{req.telemetry.prism_ms} ms" if req.telemetry.prism_ms is not None else "N/A"} | `{req.telemetry.model_versions.get('prism', 'N/A')}` |
| Sarvam 105B Simplification | {req.telemetry.llm_ms} ms | `{req.telemetry.model_versions.get('llm', 'N/A')}` |
| Token Factory Embeddings | {f"{req.telemetry.embed_ms} ms" if req.telemetry.embed_ms is not None else "N/A"} | `{req.telemetry.model_versions.get('embeddings', 'N/A')}` |
| Bulbul v4 Pro TTS | {req.telemetry.tts_ms} ms | `{req.telemetry.model_versions.get('tts', 'N/A')}` |
| Sarvam Saaras v4 STT | {f"{req.telemetry.stt_ms} ms" if req.telemetry.stt_ms is not None else "Not used"} | `saaras:v4` |
| **Total End-to-End** | **{req.telemetry.total_ms} ms** | **Mode: `{req.telemetry.mode}`** |

---

## 3. Beta Tester Quality Ratings (1–5)
- **Naturalness:** {req.ratings.naturalness} / 5
- **Emotional Tone & Empathy:** {req.ratings.emotional_tone} / 5
- **Safety Emphasis Accuracy:** {req.ratings.emphasis_accuracy} / 5
- **Indian Medical Pronunciation:** {req.ratings.indian_pronunciation} / 5
- **Issue Tags:** {tags_md}

### Tester Notes
{req.notes.strip() or '_No additional notes provided._'}

---

## 4. Indian Medical Stress-Test Tokens
{tokens_md}
"""
    return Response(
        content=md,
        media_type="text/markdown; charset=utf-8",
        headers={
            "Content-Disposition": 'attachment; filename="bulbul-v4-pro-beta-report.md"'
        },
    )
