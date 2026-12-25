from __future__ import annotations

import base64
import json
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, File, Form, Header, HTTPException, UploadFile
from fastapi.responses import Response

from data.samples import LANGUAGE_LABELS, SAMPLE_RAW_TEXTS, SAMPLES_META
from models.schemas import (
    AnalyzeResponse,
    ChatRequest,
    ChatResponse,
    DoctorGender,
    FeedbackExportRequest,
    LanguageCode,
    ReplayRequest,
    ReplayResponse,
    SampleMetadata,
    STTResponse,
    TelemetryMetrics,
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
    """Run the 3-step Sarvam pipeline: Document AI -> Sarvam 105B -> Bulbul v4 Pro."""
    if not sample_id and not file and not raw_text_override:
        raise HTTPException(
            status_code=400,
            detail="Please upload a medical report or prescription.",
        )

    try:
        # Step 1: Extract text (from cached raw_text_override on language switch, sample, or uploaded file)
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

        # Step 2: Simplify & generate expressive script via Sarvam 105B
        structured, llm_meta = await sarvam_client.simplify_medical_text(
            raw_text=raw_text,
            language=language,
            voice_preset=voice_preset,
            api_key=x_sarvam_api_key,
        )

        # Step 3: Synthesize full audio + critical safety clip via Bulbul v4 Pro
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

    modes = {doc_meta["mode"], llm_meta["mode"], tts_meta["mode"]}
    if modes == {"mock"}:
        overall_mode = "mock"
    elif "mock" in modes or "hybrid_fallback" in modes:
        overall_mode = "hybrid_fallback"
    else:
        overall_mode = "live"

    notes = [
        m.get("note") for m in (doc_meta, llm_meta, tts_meta) if m.get("note")
    ]
    total_ms = doc_meta["ms"] + llm_meta["ms"] + tts_meta["ms"]

    telemetry = TelemetryMetrics(
        doc_ai_ms=doc_meta["ms"],
        llm_ms=llm_meta["ms"],
        tts_ms=tts_meta["ms"],
        total_ms=total_ms,
        mode=overall_mode,  # type: ignore[arg-type]
        model_versions={
            "document_ai": doc_meta["model"],
            "llm": llm_meta["model"],
            "tts": tts_meta["model"],
        },
        char_count=len(full_script),
        notes=" | ".join(notes) if notes else None,
    )

    return AnalyzeResponse(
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
        telemetry=telemetry,
    )


@router.post("/tts/replay", response_model=ReplayResponse)
async def replay_tts_segment(
    req: ReplayRequest,
    x_sarvam_api_key: Optional[str] = Header(default=None),
) -> ReplayResponse:
    """Re-synthesize a specific segment or stress-test phrase with Bulbul v4 Pro."""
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
            filename=file.filename or "recording.webm",
            content_type=file.content_type or "audio/webm",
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


@router.post("/chat", response_model=ChatResponse)
async def chat_with_assistant(
    req: ChatRequest,
    x_sarvam_api_key: Optional[str] = Header(default=None),
) -> ChatResponse:
    """Conversational Q&A powered by Sarvam 105B (report-aware or general health)."""
    if not req.message.strip():
        raise HTTPException(status_code=400, detail="Chat message cannot be empty.")

    history_dicts = [m.model_dump() for m in req.history]
    try:
        reply, meta = await sarvam_client.chat_assistant(
            message=req.message.strip(),
            history=history_dicts,
            language=req.language,
            report_context=req.report_context,
            api_key=x_sarvam_api_key,
        )
    except SarvamAPIError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
    return ChatResponse(
        reply=reply,
        language=req.language,
        model=meta["model"],
        mode=meta["mode"],
    )


@router.post("/feedback/export")
async def export_feedback_report(req: FeedbackExportRequest) -> Response:
    """Generate a downloadable Markdown or JSON Bulbul v4 Pro Beta Feedback Report."""
    timestamp = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")

    if req.format == "json":
        payload = {
            "generated_at": timestamp,
            "product": "SwasthyaVaani (Bulbul v4 Pro Beta Testers Track)",
            "language": req.language,
            "voice_preset": req.voice_preset,
            "report_title": req.report_title,
            "telemetry": req.telemetry.model_dump(),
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

    tags_md = ", ".join(f"`{tag}`" for tag in req.issue_tags) if req.issue_tags else "None flagged"

    md = f"""# Bulbul v4 Pro Beta Feedback Report — SwasthyaVaani

**Generated:** {timestamp}  
**Document Tested:** {req.report_title}  
**Target Language:** {req.language}  
**Voice Preset:** {req.voice_preset}  

---

## 1. Pipeline Latency & Telemetry
| Stage | Latency (ms) | Model / Mode |
|---|---:|---|
| Sarvam Document AI | {req.telemetry.doc_ai_ms} ms | `{req.telemetry.model_versions.get('document_ai', 'N/A')}` |
| Sarvam 105B Simplification | {req.telemetry.llm_ms} ms | `{req.telemetry.model_versions.get('llm', 'N/A')}` |
| Bulbul v4 Pro TTS | {req.telemetry.tts_ms} ms | `{req.telemetry.model_versions.get('tts', 'N/A')}` |
| Sarvam Saaras v4 STT | {f"{req.telemetry.stt_ms} ms" if req.telemetry.stt_ms is not None else "Not used"} | `saaras:v4` |
| **Total End-to-End** | **{req.telemetry.total_ms} ms** | **Mode: `{req.telemetry.mode}`** |

- **Synthesized Script Length:** {req.telemetry.char_count} characters
- **Diagnostic Notes:** {req.telemetry.notes or 'Clean run'}

---

## 2. Beta Tester Quality Ratings (1–5)
- **Naturalness:** {req.ratings.naturalness} / 5
- **Emotional Tone & Empathy:** {req.ratings.emotional_tone} / 5
- **Safety Emphasis Accuracy:** {req.ratings.emphasis_accuracy} / 5
- **Indian Medical Pronunciation:** {req.ratings.indian_pronunciation} / 5
- **Issue Tags:** {tags_md}

### Tester Notes
{req.notes.strip() or '_No additional notes provided._'}

---

## 3. Indian Medical Stress-Test Tokens
{tokens_md}
"""
    return Response(
        content=md,
        media_type="text/markdown; charset=utf-8",
        headers={
            "Content-Disposition": 'attachment; filename="bulbul-v4-pro-beta-report.md"'
        },
    )
