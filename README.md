<p align="center">
  <img width="251" height="53" alt="SwasthyaVaani Logo" src="https://github.com/user-attachments/assets/ee5a1d71-8ee1-4dea-a6dd-d5d711f209ad" />
</p>

# SwasthyaVaani · स्वास्थ्यवाणी

> **Calm, plain-language regional voice & visual explainer for Indian lab reports and prescriptions — built for the Sarvam AI Year-End Hackathon (Beta Testers Track).**

[![Live App](https://img.shields.io/badge/Live%20App-swasthyavaani--5qzp.onrender.com-089E26?style=flat-square)](https://swasthyavaani-5qzp.onrender.com/)
[![Hackathon](https://img.shields.io/badge/Sarvam%20AI-Year--End%20Hackathon%20%C2%B7%20Beta%20Testers-089E26?style=flat-square)](#2-the-30-second-overview)
[![Demo Video](https://img.shields.io/badge/Demo%20Video-Watch%201080p%20on%20Google%20Drive-DC2626?style=flat-square)](https://drive.google.com/file/d/1xyQpZ-zre8oe1k0LBrrl_PUM7kguL4rL/view?usp=sharing)
[![Frontend](https://img.shields.io/badge/Frontend-React%2018%20%2B%20Vite%20%2B%20Tailwind-2563EB?style=flat-square)](#9-local-setup--environment-variables)
[![Backend](https://img.shields.io/badge/Backend-Python%203.10%2B%20%C2%B7%20FastAPI-166B54?style=flat-square)](#7-fastapi-endpoint-reference)
[![Languages](https://img.shields.io/badge/Languages-All%2022%20Indian%20Languages%20%2B%20en--IN-EE8828?style=flat-square)](#4-sarvam-ai-product-integration-table)
[![Audio](https://img.shields.io/badge/Visualizer-Web%20Audio%20API%20%2B%20Canvas%2060fps-7A1C1C?style=flat-square)](#5-complete-feature-walkthrough)

---

## Table of Contents

1. [Title & Badges](#swasthyavaani--स्वास्थ्यवाणी)
2. [The 30-Second Overview](#2-the-30-second-overview)
3. [System Architecture & End-to-End Flow](#3-system-architecture--end-to-end-flow)
4. [Sarvam AI Product Integration Table](#4-sarvam-ai-product-integration-table)
5. [Complete Feature Walkthrough](#5-complete-feature-walkthrough)
6. [Engineering Challenges Solved](#6-engineering-challenges-solved)
7. [FastAPI Endpoint Reference](#7-fastapi-endpoint-reference)
8. [2-Minute Reviewer / Judge Demo Script](#8-2-minute-reviewer--judge-demo-script)
9. [Local Setup & Environment Variables](#9-local-setup--environment-variables)
10. [Project Directory Tree](#10-project-directory-tree)
11. [Media, Screenshots & Demo Video](#11-media-screenshots--demo-video)
12. [Privacy, Safety & Known Limitations](#12-privacy-safety--known-limitations)
13. [Team & Credits](#13-team--credits)

---

## 2. The 30-Second Overview

- **Who it helps & problem solved:** Across India, millions of patients and elderly parents receive dense English pathology reports and handwritten/printed prescriptions they cannot interpret. Generic robotic TTS sounds cold and mispronounces Indian medicine brands (`Glycomet-GP`), dosages (`1-0-1`, `500mg`), lab units (`mg/dL`), and regional code-mixing.
- **What SwasthyaVaani builds:** A responsive, zero-bloat **4-step Patient Guide** (`Upload` → `Voice Guide` → `Parameters` → `Safety`), voice-enabled report Q&A chatbots, and a dedicated **Beta Tester Lab** for Sarvam engineers and judges.
- **Built for the Beta Testers Track:** Configured with `SARVAM_TTS_MODEL=bulbul:v4-pro` (with automatic `bulbul:v3` fallback), SwasthyaVaani powers Male (`shubh`) and Female (`ritu`) doctor voices, `0.85x / 1.0x / 1.15x` playback speeds, a 1-click *Replay Safety Note*, per-reply chatbot *Listen* buttons, and a 60fps audio-reactive **Swara Chakra** `<canvas>` visualizer.

---

## 3. System Architecture & End-to-End Flow

```mermaid
flowchart TD
    U["Browser UI (React + Vite)<br/>Upload JPG/PNG/PDF or Mic (16kHz Mono PCM WAV)"] -->|"REST + Optional X-Sarvam-Api-Key"| API["FastAPI Backend<br/>backend/routes/analyze.py"]

    API -->|"1. Async OCR Job"| DOC["Sarvam Document AI<br/>/doc-ai/v1/job/parse"]
    DOC -->|"Extracted Text"| PRISM["Sarvam Prism<br/>/v2/systemone (sarvam-prism)"]
    PRISM -->|"Medical Guardrail + Triage"| LLM["Sarvam 105B<br/>sarvam-105b (JSON)"]
    DOC -->|"Chunked Text"| EMB["Token Factory Embeddings<br/>/v2/embeddings (embeddinggemma-2)"]

    LLM -->|"Summary & Scripts"| TTS["Bulbul TTS<br/>/text-to-speech (bulbul:v4-pro / bulbul:v3)"]
    U -->|"Mic Audio (audio/wav)"| STT["Saaras STT / Dictate<br/>/speech-to-text · /v2/dictate"]
    U -->|"Chat Q&A + Retrieved Chunks"| CHAT["Token Factory Chat<br/>sarvam-105b-conversations"]
    U -->|"Script / Extended Languages"| TR["Mayura & Sarvam Translate<br/>/translate (mayura:v1 / sarvam-translate:v1)"]
    U -->|"Optional Family Pack / Follow-up"| OPT["Content Studio Dubbing (/dubbing/jobs)<br/>Voice Agents (/voice-agents/v1/calls)<br/>Indus Cowork (.md + .json Export)"]

    TTS -->|"Base64 WAV + Structured JSON"| UI["Steps 1-4 · Swara Chakra Canvas<br/>Voice ChatBots · Print Card · Beta Tester Lab"]
    CHAT --> UI
    TR --> UI
```

---

## 4. Sarvam AI Product Integration Table

| Product | User-Facing Role (Direct in Patient Guide) | Exact Model / Endpoint (from code) | Status | Setup / Billing Note |
|---|---|---|---|---|
| **Sarvam 105B** | Clinical simplification, parameter/medicine breakdown, safety warnings, doctor questions | `sarvam-105b` via Token Factory `/chat/completions` | **Live (Core)** | Standard Sarvam API billing |
| **Token Factory** | Low-latency chatbot routing + in-memory semantic report retrieval for *Ask About This Report* | `sarvam-105b-conversations`, `embeddinggemma-2` via `/v2/embeddings` | **Live (Core)** | Configurable via `SARVAM_TOKEN_FACTORY_BASE_URL` |
| **Sarvam Prism** | Pre-LLM non-medical upload guardrail, Step 2 triage confidence pill, chat safety check | `sarvam-prism` via `POST /v2/systemone` | **Live (Core)** | Standard Sarvam API billing |
| **Saaras** | Raw speech-to-text mic input in floating *SwasthyaVaani Assistant* and *Ask About This Report* | `saaras:v4` (fallback `saaras:v3`) via `POST /speech-to-text` | **Live (Core)** | Browser converts mic audio to 16 kHz mono WAV |
| **Bulbul** | Step 2 *Swara Chakra* Male/Female doctor voice playback, *Replay Safety Note*, chat *Listen* | `bulbul:v4-pro` (fallback `bulbul:v3`), speakers `shubh` / `ritu` | **Live (Core)** | Extended 12 langs map to closest phonetic sibling (`kok-IN` → `mr-IN`, etc.) |
| **Dictate** | Step 4 *Dictate Doctor Visit Notes* (with *Show What Dictate Fixed*) + Step 2 Q&A *Smart Clean* toggle | `POST /v2/dictate` (with report-extracted `vocabulary`) | **Live (Optional Config)** | Per-minute billing / plan access on `/v2/dictate` |
| **Mayura / Sarvam Translate** | Step 2 `Native \| Roman \| Spoken Form` switcher + all 22 Indian languages in Navbar | `mayura:v1` (11 core langs) & `sarvam-translate:v1` (12 extended langs) via `POST /translate` | **Live (Core)** | Same-language script conversion uses `source_language_code="auto"` |
| **Document AI** | Step 1 OCR text extraction + Step 2 *Download Translated Report* | `/doc-ai/v1/job/parse` & `POST /translate/document/jobs` | **Live (Core)** | Document translation requires plan access on `/translate/document/jobs` |
| **Voice Agents** | Step 4 *Schedule Reminder / Follow-Up Call* + tailored medicine reminder script generator | `POST /voice-agents/v1/calls` (requires `SARVAM_VOICE_AGENT_ID`) | **Live (Optional Config)** | Returns honest `needs_id` + copyable script when Agent ID is unset |
| **Content Studio** | Step 2 *Family Pack* multi-language voice dubbing (`Create Multi-Language Family Dub`) | `POST /dubbing/jobs`, `start`, `live-status`, `export-status` | **Live (Optional Config)** | Pay-as-you-go per source minute × target languages |
| **Cowork** | Step 4 *Send Caregiver Pack to Cowork* (`.md` + `.json` download & clipboard prompt + workspace link) | Workspace pack export targeting `https://indus.sarvam.ai/indus` | **Workspace Export** | No-code workspace; not a REST API call |

---

## 5. Complete Feature Walkthrough

### Patient Guide (4-Step Wizard)
- **Step 1 — Upload (`25%`):** Zero-scroll desktop layout with drag-and-drop or file picker (`.jpg`, `.jpeg`, `.png`, `.pdf`), segmented Voice Tone selector (**Warm Family Doctor · Default · Normal pace** vs. **Gentle Caregiver · Slower for elders**), and a full-screen read-only animated lotus loader overlay.
- **Step 2 — Voice Guide (`50%`):**
  - **Swara Chakra Visualizer:** 60fps HTML5 `<canvas>` rainbow lotus frequency spectrum, counter-rotating mandala rings, and twinkling starbursts driven by the Web Audio API (`AnalyserNode`).
  - **Doctor Voice & Speed:** Male (`shubh`) / Female (`ritu`) speaker toggle synced with Bulbul TTS, `0.85x Slow / 1.0x Normal / 1.15x` speed pills, and *Replay Safety Note*.
  - **Guardrail & Triage:** If Sarvam Prism + Sarvam 105B mark `is_medical_document: false`, Steps 3–4 are disabled and the primary CTA switches to *Upload a Valid Medical Report*.
  - **Script & Family Sharing:** Mayura `Native Script | Roman (Hinglish) | Spoken Form` switcher (synthesizing spoken-form TTS for clearer digits/units), WhatsApp summary share, `.wav` download (`Save Audio`), and **Family Pack** (Content Studio dubbing + Document Translation).
- **Step 3 — Parameters / Medicines Breakdown (`75%`):** Multi-column responsive cards showing Normal (`#166B54`), Borderline (`#A66310`), or Consult Doctor (`#A62626`) badges, reference ranges, or Morning/Afternoon/Night prescription schedules (*Dinacharya*).
- **Step 4 — Safety & Next Doctor Visit (`100%`):** Critical safety warnings, numbered doctor questions, **Dictate Doctor Visit Notes**, **Follow-Up Call (Voice Agent · Samvaad)**, **Send Caregiver Pack to Cowork**, and 1-click **Print / Save Visit Card** (`@media print` forces crisp `#FFFFFF` paper & `#1A1A1A` ink even in Dark Mode).

### Voice-Enabled ChatBots
- **Floating *SwasthyaVaani Assistant*** (bottom-right on all screens) and Step 2's ***Ask About This Report*** modal (grounded via `embeddinggemma-2` chunks + Prism safety checks).
- Both support client-side 16 kHz mono PCM WAV recording (`audioToWav.js`), Saaras/Dictate transcription, and per-bubble `Listen` TTS playback.

### Beta Tester Lab
- Built specifically for **judges and Sarvam engineers** (keeping the Patient Guide clean for families) with 4 focused sections:
  1. **Session Latency Strip:** Measured `ms` and model IDs for the active session (`Document AI`, `Prism`, `Sarvam 105B`, `Bulbul TTS`, plus `Saaras`, `Dictate`, `Translate` when used).
  2. **Bulbul Stress-Test Token Replay:** Auto-extracted medical tokens (`1-0-1`, `500mg`, `mg/dL`, brand names) + custom sentence tester with Male/Female live voice comparison.
  3. **Structured Feedback Form:** `1–5` ratings (*Naturalness*, *Emotional Tone*, *Emphasis Accuracy*, *Indian Pronunciation*), issue tags, and notes.
  4. **1-Click Export:** Downloads `bulbul-v4-pro-beta-report.md` or `.json`.

### UI/UX Craft
- **Light / Dark Mode:** Navbar Sun/Moon toggle persisted in `localStorage` (`sv-theme`) with an inline `<head>` boot script for zero-flash loading.
- **Navigation & BYOK:** Clicking `SwasthyaVaani स्वास्थ्यवाणी` returns to Step 1; `⚙️ Settings` stores `sv_sarvam_api_key` and optional `sv_sarvam_voice_agent_id` in `localStorage`; floating 10s auto-dismiss toasts prevent layout shifts.

---

## 6. Engineering Challenges Solved

1. **Fixing `audio/webm;codecs=opus` HTTP 400 on Saaras STT:** Browser `MediaRecorder` emits parameterized WebM MIME types rejected by Sarvam STT. `frontend/src/utils/audioToWav.js` decodes, downmixes to mono, resamples to 16 kHz via `OfflineAudioContext`, and encodes a 44-byte RIFF/WAVE PCM `audio/wav` blob (with a `ScriptProcessorNode` fallback), while `sarvam_client._sanitize_audio_upload` strips codec suffixes and verifies `RIFF` headers (with optional `ffmpeg` fallback if installed).
2. **Preventing Sarvam 105B `finish=length` JSON Truncation:** Constrained prompt schema limits, set `temperature=0.2`, stripped `<think>...</think>` blocks and markdown fences, extracted outermost `{...}`, and added an ultra-concise automatic retry if `finish_reason == "length"`.
3. **Extended-Language Bulbul TTS HTTP 400 (`kok-IN` Fix):** Mapped the 12 extended `sarvam-translate:v1` languages (such as Konkani `kok-IN`) to their closest phonetic/script Bulbul sibling (`mr-IN`, `bn-IN`, `hi-IN`) inside `synthesize_speech()` so all 22 languages produce speech reliably.
4. **Content Studio Dubbing `/dubbing/jobs` & S3 Upload:** Updated from `/dubbing/v1/jobs` to `/dubbing/jobs`, unwrapped nested `data` JSON payloads, and omitted Azure-only `x-ms-blob-type` headers on S3 presigned `PUT` uploads.
5. **Single `MediaElementAudioSourceNode` Reuse:** Tracked `<audio>` elements in a `WeakMap` inside `AudioExplanationCard.jsx` so switching Male/Female voices or replaying safety clips never throws Web Audio duplicate-node errors.
6. **Dark-Mode Safe Printing:** Added `@media print` overrides in `frontend/src/index.css` forcing `#FFFFFF` background and `#1A1A1A` text on `.print-only` so Step 4's Doctor Visit Card prints cleanly from Dark Mode.

---

## 7. FastAPI Endpoint Reference

| Method | Endpoint | Purpose | Key Request Fields / Headers | Key Response Fields |
|---|---|---|---|---|
| `GET` | `/health` | Service health & mock flag | — | `status`, `service`, `mock_mode` |
| `GET` | `/api/samples` | Sample metadata list | — | `SampleMetadata[]` |
| `POST` | `/api/analyze` | OCR → Prism → 105B → Embeddings → Bulbul TTS | `file`, `language`, `voice_preset`, `doctor_gender`, `X-Sarvam-Api-Key` | `is_medical_document`, `prism_triage`, `summary`, `lab_parameters`, `medicines`, `audio_base64`, `telemetry`, `session_id` |
| `POST` | `/api/tts/replay` | Re-synthesize text or switch Male/Female voice | `text`, `language`, `voice_preset`, `doctor_gender`, `X-Sarvam-Api-Key` | `audio_base64`, `tts_ms`, `model_used`, `mode` |
| `POST` | `/api/stt` | Transcribe `audio/wav` mic recording via Saaras | `file` (`query.wav`), `X-Sarvam-Api-Key` | `transcript`, `language_code`, `stt_ms`, `model_used` |
| `POST` | `/api/dictate` | Vocabulary-aware medical dictation | `file`, `language_code`, `mode`, `vocabulary_terms`, `X-Sarvam-Api-Key` | `raw_transcript`, `finished_text`, `corrections`, `dictate_ms` |
| `POST` | `/api/translate` | Translate or convert script (`native` / `roman` / `spoken-form-in-native`) | `text`, `source_language`, `target_language`, `output_script`, `speaker_gender` | `translated_text`, `model_used`, `output_script`, `translate_ms` |
| `POST` | `/api/document/translate` (alias `/api/translate/document`) | Start layout-preserving document translation job | `file`, `target_language`, `X-Sarvam-Api-Key` | Job JSON from Sarvam Document Translation |
| `POST` | `/api/chat` | Conversational Q&A with Prism safety + semantic retrieval | `message`, `history`, `language`, `report_context`, `session_id` | `reply`, `model_used`, `prism_safety_note`, `retrieved_chunks` |
| `POST` | `/api/voice-agent/call` | Trigger Samvaad follow-up call (or return script if unconfigured) | `phone_number`, `language`, `reminder_time`, `report_summary`, `agent_id_override` | `status` (`dispatched` / `needs_id`), `call_id`, `message`, `agent_blueprint` |
| `POST` | `/api/voice-agent/webhook` | Receive Voice Agent webhook events | JSON payload | `received`, `event` |
| `POST` | `/api/content-studio/dub` | Create, upload WAV to S3, and start Dubbing job | `audio_base64`, `source_language`, `target_languages` | `job_id`, `status`, `target_languages` |
| `GET` | `/api/content-studio/dub/{job_id}` | Poll dubbing job progress & export URLs | `job_id` path param | `job_id`, `status`, `progress`, `downloads` |
| `POST` | `/api/feedback/export` | Export Beta Tester Lab `.md` or `.json` report | `format`, `language`, `telemetry`, `ratings`, `issue_tags`, `notes` | File download (`bulbul-v4-pro-beta-report.md` / `.json`) |

---

## 8. 2-Minute Reviewer / Judge Demo Script

1. Open the live app at **https://swasthyavaani-5qzp.onrender.com/** (or `http://localhost:5173` locally) and click **`⚙️` Settings** in the top-right to verify or paste your Sarvam API key (if not already configured on the server).
2. **Guardrail Check:** Upload any non-medical image (e.g., an event badge or screenshot) → confirm Step 2 explains it is not a medical report and blocks Steps 3–4.
3. **Upload Sample Report:** Return to Step 1, keep **Warm Family Doctor · Default · Normal pace**, and upload an anonymized lab report or prescription.
4. **Step 2 (Voice Guide):** Click **Play** on the **Swara Chakra** visualizer, switch **Male Doctor ↔ Female Doctor**, test **`0.85x Slow`**, toggle **Roman (Hinglish)** / **Spoken Form**, and open **WhatsApp** / **Save Audio** / **Family Pack**.
5. **Voice Q&A:** Click **Ask About This Report**, tap the **Mic** icon to ask a question in your chosen language (compare `Raw STT` vs `Smart Clean`), then click **Listen** on the reply.
6. **Steps 3 & 4:** Walk through **Lab Parameters / Medicine Schedule**, then on Step 4 test **Dictate Doctor Visit Notes**, **Print / Save Visit Card**, and toggle **Light / Dark Mode** (`☀️`/`🌙`).
7. **Beta Tester Lab:** Switch to **Beta Tester Lab** in the navbar to inspect real session latencies, replay tricky Indian medical tokens, and export `.md` / `.json` feedback.

---

## 9. Local Setup & Environment Variables

### Prerequisites
- **Python 3.10+**
- **Node.js 18+** and **npm**
- **Sarvam AI API Key** (`backend/.env` or browser `⚙️` Settings)
- *Optional:* `ffmpeg` on `PATH` (only used as a server-side fallback if a non-WAV client bypasses the browser's `audioToWav.js` converter)

### Backend Setup

**Windows (PowerShell):**
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
```

**macOS / Linux:**
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn main:app --reload --port 8000
```

### Frontend Setup (Windows PowerShell & macOS/Linux)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api/*` and `/health` to `http://127.0.0.1:8000` (configured in `frontend/vite.config.js`).

### Environment Variables (`backend/.env.example`)

| Variable | Scope | Required? | Default / Example | Purpose & Plan/Billing Note |
|---|---|---|---|---|
| `SARVAM_API_KEY` | Backend | Optional if BYOK used | `your_sarvam_api_key_here` | Server default key; overridden per request by `X-Sarvam-Api-Key` header |
| `SARVAM_BASE_URL` | Backend | No | `https://api.sarvam.ai` | Base URL for Sarvam REST APIs |
| `SARVAM_TOKEN_FACTORY_BASE_URL` | Backend | No | `https://api.sarvam.ai/v2` | Token Factory OpenAI-compatible base URL |
| `SARVAM_LLM_MODEL` | Backend | No | `sarvam-105b` | Structured clinical report analysis model |
| `SARVAM_CHAT_MODEL` | Backend | No | `sarvam-105b-conversations` | Conversational chatbot model |
| `SARVAM_TTS_MODEL` | Backend | No | `bulbul:v4-pro` | Primary Bulbul TTS model |
| `SARVAM_TTS_FALLBACK_MODEL` | Backend | No | `bulbul:v3` | Fallback TTS model if primary is unavailable |
| `SARVAM_STT_MODEL` | Backend | No | `saaras:v4` | Speech-to-Text model for `/api/stt` |
| `SARVAM_VOICE_AGENT_ID` | Backend | Optional | *(empty)* | Samvaad Voice Agent ID; also configurable in UI Settings |
| `SARVAM_DUBBING_ENABLED` | Backend | No | `true` | Enables Content Studio Dubbing; pay-as-you-go per-minute billing applies |
| `USE_MOCK_SARVAM` | Backend | No | `false` | Keeps mock fallback disabled (`false`) so real API errors surface honestly |
| `PORT` | Backend | No | `8000` | Reference port for Uvicorn (`--port 8000`) |

> **BYOK Support:** Judges can run the app without editing `backend/.env` by pasting their own Sarvam key in **⚙️ Settings**. It is stored in browser `localStorage` (`sv_sarvam_api_key`) and sent via `X-Sarvam-Api-Key`.

---

## 10. Project Directory Tree

```text
SwasthyaVaani/
├── backend/
│   ├── data/
│   │   └── samples.py               # Language maps (MAYURA_LANGUAGES & TRANSLATE_V1_LANGUAGES)
│   ├── models/
│   │   └── schemas.py               # Pydantic schemas for all 11-product endpoints
│   ├── routes/
│   │   └── analyze.py               # FastAPI router (/api/*)
│   ├── services/
│   │   └── sarvam_client.py         # Async Sarvam AI client & session embeddings
│   ├── .env.example                 # Environment variable template
│   ├── main.py                      # FastAPI app, CORS, /health
│   └── requirements.txt
├── frontend/
│   ├── public/
│   │   └── favicon.svg              # Custom lotus-and-stethoscope SVG favicon
│   ├── src/
│   │   ├── components/
│   │   │   ├── AudioExplanationCard.jsx
│   │   │   ├── BetaTesterLab.jsx
│   │   │   ├── BreakdownCards.jsx
│   │   │   ├── FloatingChatBot.jsx
│   │   │   ├── GopuramHeader.jsx
│   │   │   ├── ParametersStep.jsx
│   │   │   ├── ReportQAModal.jsx
│   │   │   ├── SafetyStep.jsx
│   │   │   ├── SettingsModal.jsx
│   │   │   ├── SwaraChakraVisualizer.jsx
│   │   │   ├── TempleMotifs.jsx
│   │   │   ├── ToastNotification.jsx
│   │   │   ├── UploadMandapa.jsx
│   │   │   └── WizardProgressBar.jsx
│   │   ├── context/
│   │   │   └── ThemeContext.jsx     # Light / Dark mode state (sv-theme)
│   │   ├── utils/
│   │   │   ├── apiKey.js            # BYOK & Voice Agent ID localStorage helpers
│   │   │   ├── audioToWav.js        # 16 kHz mono PCM WAV converter
│   │   │   └── useVoiceRecorder.js  # Shared mic hook for Saaras & Dictate
│   │   ├── App.jsx
│   │   ├── index.css                # Light/Dark CSS tokens & @media print rules
│   │   └── main.jsx
│   ├── index.html                   # Zero-flash theme boot script & Google Fonts
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── docs/
│   └── swasthyavaani-demo.mp4       # Synced 1080p Full HD demo video with Bulbul voiceover
├── Report/                          # Sample pathology report test images
├── .dockerignore
├── .gitignore
├── Dockerfile                       # Multi-stage React + FastAPI single-app container
├── README.md
└── render.yaml                      # Render.com 1-click free Blueprint config
```

---

## 11. Media, Screenshots & Demo Video

### Demo Walkthrough Video (1080p Full HD · Synced Bulbul Voiceover)

- **▶️ Watch Online (No Download Needed):** [SwasthyaVaani 1080p Demo Video on Google Drive](https://drive.google.com/file/d/1xyQpZ-zre8oe1k0LBrrl_PUM7kguL4rL/view?usp=sharing)
- **📦 Direct Repo Copy:** [docs/swasthyavaani-demo.mp4 (1920×1080 · 1m 48s · 4.2 MB)](docs/swasthyavaani-demo.mp4) · [Raw Download](https://raw.githubusercontent.com/Shinde-Avinash/SwasthyaVaani-/main/docs/swasthyavaani-demo.mp4)

> *Walkthrough covers: Settings BYOK → Sample CBC Upload → Cultural Lotus Loader → Swara Chakra Male & Female Doctor Voices → Mayura Roman (Hinglish) → Ask About This Report → Step 3 Lab Parameters → Step 4 Safety & Dark Mode → Beta Tester Lab.*

[![Watch SwasthyaVaani 1080p Demo](https://github.com/user-attachments/assets/52a8a5eb-9ede-446f-ac9f-63d93138bbbc)](https://drive.google.com/file/d/1xyQpZ-zre8oe1k0LBrrl_PUM7kguL4rL/view?usp=sharing)

### Application Screenshots

**Patient Guide — Upload & Voice Explanation Flow**
<img width="1919" height="1078" alt="SwasthyaVaani Screenshot 1" src="https://github.com/user-attachments/assets/5750797f-f688-44c3-aeef-64ab63625c52" />

**Swara Chakra Voice Player, Summary & Guided Steps**
<img width="1919" height="1078" alt="SwasthyaVaani Screenshot 2" src="https://github.com/user-attachments/assets/52a8a5eb-9ede-446f-ac9f-63d93138bbbc" />

---

## 12. Privacy, Safety & Known Limitations

- **Medical Disclaimer:** SwasthyaVaani is an educational explainer powered by Sarvam AI and is **not** a substitute for professional medical diagnosis, advice, or treatment. Always consult a qualified physician.
- **Privacy & Storage:** Uploaded documents are read in memory and never persisted to a database; session embeddings (`embeddinggemma-2`) are stored in-memory per `session_id` (`_SESSION_EMBEDDINGS` in `sarvam_client.py`) and cleared on a new upload (`clear_session_embeddings`). BYOK API keys stay in browser `localStorage` and are forwarded only per request via `X-Sarvam-Api-Key`.
- **Known Limitations:**
  - **Voice Agents (Samvaad):** Live outbound PSTN calls require a configured `SARVAM_VOICE_AGENT_ID`; otherwise the UI returns `needs_id` and provides a ready-to-copy call script.
  - **Optional Plan / Billing Endpoints:** Sarvam Dictate (`/v2/dictate`), Content Studio Dubbing (`/dubbing/jobs`), and Document Translation (`/translate/document/jobs`) may require plan access or incur per-minute billing.
  - **Extended Language TTS:** Bulbul TTS natively supports 11 core languages; the 12 extended `sarvam-translate:v1` languages are synthesized via closest phonetic sibling mapping (`kok-IN` → `mr-IN`, etc.).
  - **Indus Cowork:** Implemented as a `.md` + `.json` Caregiver Pack export rather than a live REST integration.

---

## 13. Team & Credits

- **Project:** SwasthyaVaani · स्वास्थ्यवाणी
- **Team:** **VRS Foundation**
  - **Avinash Shinde** — shindeavinashr2015@gmail.com · [github.com/Shinde-Avinash](https://github.com/Shinde-Avinash/)
  - **Shubham Garad** — garadshubham928@gmail.com · [github.com/garadshubham928](https://github.com/garadshubham928)
  - **Vijay Shinde** — shindevijay595@gmail.com · [github.com/VijayShinde1996](https://github.com/VijayShinde1996)
- **Powered by:** [Sarvam AI](https://www.sarvam.ai/) (Year-End Hackathon · Beta Testers Track)
