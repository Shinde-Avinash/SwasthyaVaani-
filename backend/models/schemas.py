from __future__ import annotations

from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field

LanguageCode = Literal[
    "hi-IN", "mr-IN", "ta-IN", "te-IN", "kn-IN", "bn-IN", "gu-IN",
    "ml-IN", "pa-IN", "od-IN", "en-IN",
    "as-IN", "brx-IN", "doi-IN", "kok-IN", "ks-IN", "mai-IN",
    "mni-IN", "ne-IN", "sa-IN", "sat-IN", "sd-IN", "ur-IN",
]

VoicePreset = Literal["warm_doctor", "gentle_caregiver"]
DoctorGender = Literal["male", "female"]
OutputScriptMode = Literal["native", "roman", "spoken-form-in-native"]


class LabParameter(BaseModel):
    name: str
    value: str
    unit: str = ""
    reference_range: str = ""
    status: Literal["normal", "attention", "urgent"] = "normal"
    plain_meaning: str


class MedicineItem(BaseModel):
    name: str
    dosage: str
    timing_code: str = Field(
        default="1-0-1",
        description="Indian prescription notation like 1-0-1, 1-0-0, 0-0-1",
    )
    morning: bool = False
    afternoon: bool = False
    night: bool = False
    food_instruction: Literal["before_food", "after_food", "with_food", "anytime"] = "after_food"
    purpose: str
    safety_note: Optional[str] = None


class ScriptSegment(BaseModel):
    id: str
    text: str
    tone: Literal["reassuring", "informative", "important_reminder", "warm_closing"] = "informative"
    emphasis_words: List[str] = Field(default_factory=list)
    is_critical_safety: bool = False


class StressTestToken(BaseModel):
    token: str
    category: Literal[
        "medicine_brand",
        "dosage_pattern",
        "unit",
        "code_mix",
        "date_or_number",
    ]
    context_sentence: str


class PrismTriageResult(BaseModel):
    is_medical_document: bool = True
    document_type: str = "pathology_lab"
    document_type_confidence: float = 0.0
    urgency_level: str = "routine"
    urgency_confidence: float = 0.0
    lab_data_anomaly: bool = False
    prism_ms: int = 0


class EcosystemProductStatus(BaseModel):
    id: str
    name: str
    role: str
    endpoint: str
    status: Literal["live", "not_run", "needs_id", "workspace_export"] = "not_run"
    latency_ms: Optional[int] = None
    outcome: str = "Not run yet"


class TelemetryMetrics(BaseModel):
    doc_ai_ms: int
    llm_ms: int
    tts_ms: int
    prism_ms: Optional[int] = None
    embed_ms: Optional[int] = None
    stt_ms: Optional[int] = None
    dictate_ms: Optional[int] = None
    translate_ms: Optional[int] = None
    total_ms: int
    mode: Literal["live", "mock", "hybrid_fallback"] = "live"
    model_versions: Dict[str, str] = Field(default_factory=dict)
    char_count: int = 0
    notes: Optional[str] = None


class MedicalExplanationSchema(BaseModel):
    is_medical_document: bool = True
    report_type: Literal["lab_report", "prescription", "mixed"] = "lab_report"
    summary: str
    lab_parameters: List[LabParameter] = Field(default_factory=list)
    medicines: List[MedicineItem] = Field(default_factory=list)
    safety_warnings: List[str] = Field(default_factory=list)
    doctor_questions: List[str] = Field(default_factory=list)
    script_segments: List[ScriptSegment] = Field(default_factory=list)
    full_narration_script: str
    critical_safety_script: str
    stress_test_tokens: List[StressTestToken] = Field(default_factory=list)


class AnalyzeResponse(MedicalExplanationSchema):
    session_id: str
    language: LanguageCode
    language_label: str
    voice_preset: VoicePreset
    raw_extracted_text: str
    audio_base64: str
    audio_mime_type: str = "audio/wav"
    critical_audio_base64: Optional[str] = None
    prism_triage: Optional[PrismTriageResult] = None
    embeddings_indexed: int = 0
    vocabulary_terms: List[str] = Field(default_factory=list)
    telemetry: TelemetryMetrics


class SampleMetadata(BaseModel):
    id: str
    title: str
    subtitle: str
    category: Literal["lab_report", "prescription"]
    badge: str
    preview_lines: List[str]


class ReplayRequest(BaseModel):
    text: str
    language: LanguageCode = "hi-IN"
    voice_preset: VoicePreset = "warm_doctor"
    doctor_gender: DoctorGender = "male"


class ReplayResponse(BaseModel):
    audio_base64: str
    audio_mime_type: str = "audio/wav"
    tts_ms: int
    mode: Literal["live", "mock", "hybrid_fallback"]
    model_used: str
    notes: Optional[str] = None


class STTResponse(BaseModel):
    transcript: str
    language_code: Optional[str] = None
    model: str = "saaras:v4"
    stt_ms: int = 0


class DictateResponse(BaseModel):
    raw_transcript: str
    finished_text: str
    corrections: List[str] = Field(default_factory=list)
    dictate_ms: int = 0
    model: str = "dictate"


class TranslateTextRequest(BaseModel):
    text: str
    source_language: LanguageCode = "hi-IN"
    target_language: LanguageCode = "hi-IN"
    output_script: OutputScriptMode = "native"
    speaker_gender: DoctorGender = "male"


class TranslateTextResponse(BaseModel):
    translated_text: str
    model_used: str
    output_script: OutputScriptMode
    translate_ms: int


class FeedbackRatings(BaseModel):
    naturalness: int = Field(ge=1, le=5, default=5)
    emotional_tone: int = Field(ge=1, le=5, default=5)
    emphasis_accuracy: int = Field(ge=1, le=5, default=4)
    indian_pronunciation: int = Field(ge=1, le=5, default=5)


class FeedbackExportRequest(BaseModel):
    format: Literal["markdown", "json"] = "markdown"
    language: LanguageCode
    voice_preset: VoicePreset
    report_title: str = "Uploaded Medical Document"
    telemetry: TelemetryMetrics
    stress_test_tokens: List[StressTestToken] = Field(default_factory=list)
    ecosystem_matrix: List[EcosystemProductStatus] = Field(default_factory=list)
    ratings: FeedbackRatings
    issue_tags: List[str] = Field(default_factory=list)
    notes: str = ""


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    message: str
    history: List[ChatMessage] = Field(default_factory=list)
    language: LanguageCode = "hi-IN"
    report_context: Optional[str] = None
    session_id: Optional[str] = None


class ChatResponse(BaseModel):
    reply: str
    language: LanguageCode
    model: str
    mode: Literal["live", "mock", "hybrid_fallback"] = "live"
    prism_safety_note: Optional[str] = None
    retrieved_chunks: int = 0
    prism_ms: Optional[int] = None


class VoiceAgentCallRequest(BaseModel):
    phone_number: str
    language: LanguageCode = "hi-IN"
    reminder_time: str = "08:00 AM"
    report_summary: str
    agent_id_override: Optional[str] = None


class VoiceAgentCallResponse(BaseModel):
    status: Literal["dispatched", "needs_id", "error"]
    message: str
    call_id: Optional[str] = None
    agent_blueprint: str


class DubbingJobRequest(BaseModel):
    audio_base64: str
    source_language: LanguageCode = "hi-IN"
    target_languages: List[LanguageCode]


class DubbingJobResponse(BaseModel):
    job_id: str
    status: str
    target_languages: List[LanguageCode]


class DubbingStatusResponse(BaseModel):
    job_id: str
    status: str
    progress: int = 0
    downloads: Dict[str, str] = Field(default_factory=dict)
