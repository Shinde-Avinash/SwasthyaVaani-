# SwasthyaVaani · स्वास्थ्यवाणी

> **Empathetic Lab Report & Prescription Explainer** — Built for the **Sarvam AI Year-End Hackathon (Beta Testers Track · Bulbul v4 Pro)**.

SwasthyaVaani transforms dense English pathology reports and prescriptions (JPG, PNG, PDF) into calm, reassuring, audio-visual explanations across **8 Indian languages** (**Hindi, Marathi, Tamil, Telugu, Kannada, Bengali, Gujarati, and Indian English**), wrapped in a responsive **Indian Temple-Architecture & Sacred Scripture** interface.

---

## Integrated Sarvam AI Ecosystem (11 Products)

| Product | Endpoint / Model | Direct User Workflow |
|---|---|---|
| **Sarvam Document AI** | `/doc-ai/v1/job/parse` & `/translate/document/jobs` | Step 1 OCR extraction & Step 2 *Download Translated Report* |
| **Sarvam Prism** | `/v2/systemone` (`sarvam-prism`) | Step 1 medical guardrail, Step 2 triage badge, Chat safety check |
| **Sarvam 105B** | `sarvam-105b` | Steps 2–4 structured clinical simplification & doctor questions |
| **Token Factory** | `sarvam-105b-conversations` & `embeddinggemma-2` | Low-latency chat routing & session-scoped semantic report Q&A |
| **Bulbul v4 Pro** | `/text-to-speech` (`SARVAM_TTS_MODEL`) | Step 2 Swara Chakra Player (Male/Female) & Chat `Listen` buttons |
| **Sarvam Saaras v4** | `/speech-to-text` (`saaras:v4` / `saaras:v3`) | 16 kHz mono WAV voice input in both ChatBots |
| **Sarvam Dictate** | `/v2/dictate` | Step 4 *Dictate Doctor Visit Notes* & Step 2 Q&A *Smart (Dictate)* toggle |
| **Mayura & Translate v1** | `/translate` (`mayura:v1`, `sarvam-translate:v1`) | All 22 Indian languages in Navbar & Step 2 `Native \| Roman \| Spoken Form` |
| **Voice Agents (Samvaad)** | `/voice-agents/v1/calls` | Step 4 *Schedule Reminder Call* & tailored agent script generator |
| **Content Studio (Dubbing)** | `/dubbing/v1/jobs` | Step 2 *Family Pack* multi-language voice dubbing |
| **Indus Cowork** | `indus.sarvam.ai/indus` | Step 4 *Send Caregiver Pack to Cowork* (`.md` + `.json` + prompt) |

---

## Key Features

- **4-Step Guided Wizard (`25% → 50% → 75% → 100%`)**:
  1. **Step 1 — Upload**: Drag-and-drop or browse `.jpg`, `.png`, `.pdf` with segmented *Warm Family Doctor* vs. *Gentle Caregiver (Seniors)* voice tone toggle and read-only lotus loader overlay.
  2. **Step 2 — Voice Guide**: Unified plain-language summary + 60fps audio-reactive **Rainbow & Starry Swara Chakra Visualizer** (`<canvas>` + Web Audio API `AnalyserNode`), **Male / Female Doctor** voice-synced toggle, `0.85x / 1.0x / 1.15x` speed controls, **WhatsApp Share**, **Save Audio (`.wav`)**, and **Ask About This Report** modal.
  3. **Step 3 — Parameters / Dinacharya**: Multi-column lab parameter cards (*Normal / Borderline / Consult Doctor*) or daily *Morning / Afternoon / Night* medicine schedule.
  4. **Step 4 — Safety & Next Doctor Visit**: Critical safety warnings, doctor questions checklist, and **1-Click Print / Save Doctor Visit Card** (`@media print` 1-page layout).
- **Non-Medical Document Guardrail**: Automatically detects non-medical uploads (e.g., ID cards, event badges) via `is_medical_document` and guides the user back to upload a valid report.
- **Voice-Enabled ChatBots**: Both the persistent floating **SwasthyaVaani Assistant** and Step 2's **Ask About This Report** modal support voice input (client-side 16 kHz mono PCM WAV conversion via `audioToWav.js` + Saaras STT) and spoken replies (`Listen` via Bulbul TTS).
- **Bring Your Own Key (BYOK)**: Settings modal (`⚙️` in navbar) stores the user's Sarvam API key in browser `localStorage` and forwards it via `X-Sarvam-Api-Key`.
- **Light / Dark Mode**: Persistent Sun/Moon navbar toggle (`sv-theme`) with zero-flash boot and clean white-paper `@media print` Visit Card output.
- **Beta Tester Lab**: Focused 4-section Bulbul evaluation suite (Slim Session Latency Strip, Stress-Test Token Replay + Custom Test with Male/Female compare, Structured Hands-On Feedback Form, and `.md`/`.json` Export).

---

## Project Structure

```text
SwasthyaVaani/
├── backend/
│   ├── data/samples.py           # Language labels and sample metadata
│   ├── models/schemas.py         # Pydantic request/response schemas
│   ├── routes/analyze.py         # /api/analyze, /api/chat, /api/stt, /api/tts/replay, /api/feedback/export
│   ├── services/sarvam_client.py # Async Sarvam Document AI, 105B, Bulbul TTS, Saaras STT client
│   ├── main.py                   # FastAPI application & CORS configuration
│   ├── .env.example              # Environment template
│   └── requirements.txt
├── frontend/
│   ├── public/favicon.svg        # Custom lotus-and-stethoscope SVG favicon
│   ├── src/
│   │   ├── components/
│   │   │   ├── AudioExplanationCard.jsx
│   │   │   ├── BetaTesterLab.jsx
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
│   │   ├── utils/
│   │   │   ├── apiKey.js         # BYOK localStorage & X-Sarvam-Api-Key helpers
│   │   │   ├── audioToWav.js     # Client-side 16 kHz mono PCM WAV encoder
│   │   │   └── useVoiceRecorder.js
│   │   ├── App.jsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## Getting Started

### Prerequisites
- **Python 3.10+**
- **Node.js 18+** and **npm**
- A **Sarvam AI API Key** (configured in `backend/.env` or entered in the UI Settings `⚙️` modal)

### 1. Backend Setup (FastAPI)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Create `backend/.env` from `backend/.env.example`:

```env
SARVAM_API_KEY=your_sarvam_api_key_here
SARVAM_BASE_URL=https://api.sarvam.ai
SARVAM_TOKEN_FACTORY_BASE_URL=https://api.sarvam.ai/v2
SARVAM_LLM_MODEL=sarvam-105b
SARVAM_CHAT_MODEL=sarvam-105b-conversations
SARVAM_TTS_MODEL=bulbul:v4-pro
SARVAM_TTS_FALLBACK_MODEL=bulbul:v3
SARVAM_STT_MODEL=saaras:v4
SARVAM_VOICE_AGENT_ID=
SARVAM_DUBBING_ENABLED=true
PORT=8000
```

> **Optional Plan & Billing Note**: Standard pay-as-you-go Sarvam API billing applies. **Sarvam Dictate**, **Content Studio (Dubbing API)** (`source minute × target languages`), **Document Translation**, and **Voice Agents (Samvaad)** (`SARVAM_VOICE_AGENT_ID`) may require additional plan access or per-minute billing.

Start the API server:

```powershell
uvicorn main:app --reload --port 8000
```

### 2. Frontend Setup (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api/*` and `/health` requests to `http://127.0.0.1:8000`.

To create a production build:

```powershell
cd frontend
npm run build
```

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Service health check |
| `POST` | `/api/analyze` | Extracts document (Document AI), simplifies (Sarvam 105B), and synthesizes audio (Bulbul TTS) |
| `POST` | `/api/chat` | Conversational Q&A (general or report-context) via Sarvam 105B |
| `POST` | `/api/stt` | Transcribes WAV/MP3 voice input via Sarvam Saaras v4/v3 |
| `POST` | `/api/tts/replay` | Re-synthesizes text or switches Male/Female doctor voice via Bulbul TTS |
| `POST` | `/api/feedback/export` | Exports `.md` or `.json` Beta Tester diagnostic report |

> **BYOK Support**: All `/api/analyze`, `/api/chat`, `/api/stt`, and `/api/tts/replay` endpoints accept an optional `X-Sarvam-Api-Key` header that overrides the server's `.env` key.

---

## Medical Disclaimer

SwasthyaVaani is an educational medical report explainer powered by Sarvam AI and is **not** a substitute for professional medical diagnosis, advice, or treatment. Always consult a qualified physician before starting or changing any medication.
