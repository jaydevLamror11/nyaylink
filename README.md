# NyayLink (न्यायलिंक) — India's Legal Access Platform

NyayLink is an Indian legal-access platform providing voice-first, multilingual legal pre-consultation and advocate matching. Designed with a calm, dignified institutional aesthetic that honors the integrity of Indian jurisprudence.

## AI Providers & Voice Consultation Architecture

NyayLink's pre-consultation feature (`/ask`) is designed with resilient multi-tier fallback architecture, Indian PII privacy redaction, and support for 12 official Indian languages.

### 1. Supported Languages
- **en-IN** — English (India)
- **hi-IN** — हिंदी (Hindi, default)
- **bn-IN** — বাংলা (Bengali)
- **ta-IN** — தமிழ் (Tamil)
- **te-IN** — తెలుగు (Telugu)
- **mr-IN** — मराठी (Marathi)
- **gu-IN** — ગુજરાતી (Gujarati)
- **kn-IN** — ಕನ್ನಡ (Kannada)
- **ml-IN** — മലയാളം (Malayalam)
- **pa-IN** — ਪੰਜਾਬੀ (Punjabi)
- **or-IN** — ଓଡ଼ିଆ (Odia)
- **ur-IN** — اردو (Urdu, RTL layout)

### 2. Provider Routing & Automatic Failover

All external API keys are strictly server-side and never exposed to the client. Any provider whose API key is missing is silently skipped.

```
Citizen Speech Input
    │
    ├── Browser Web Speech API (Primary low-latency STT)
    │      └── Fallback: MediaRecorder 8s audio slices -> POST /api/stt
    │             ├── Tier 1: Groq Whisper-large-v3
    │             └── Tier 2: Sarvam AI Saaras:v3
    │
Intake Transcript Review ("Check what we heard")
    │
    ▼ POST /api/chat (SSE Stream)
    ├── Indian PII Redaction (Applied if provider trains on data: Aadhaar, PAN, phone, etc.)
    ├── Tier 1: Groq (openai/gpt-oss-120b)
    ├── Tier 2: Cerebras (gpt-oss-120b, 8K context token window management)
    ├── Tier 3: Google Gemini (gemini-2.0-flash)
    └── Tier 4: OpenRouter (Free tier models array)
    │
Assistant Response & Plain-Language Intake Assessment
    │
    ▼ POST /api/tts (Sentence-by-sentence prefetching queue)
    ├── Tier 1: Azure Speech Neural TTS (Dynamic region voice discovery)
    ├── Tier 2: Sarvam AI Bulbul:v3 (Native Indic voices)
    └── Tier 3: Browser SpeechSynthesis (HTTP 204 fallback)
```

#### Cooldown & Quota Management
- On HTTP 429, 5xx, network error, or timeout (STT: 20s, LLM: 25s, TTS: 15s), the failing provider enters a cooldown state.
- Cooldown starts at 60 seconds and doubles up to 15 minutes, or adopts the `Retry-After` header value.
- Automatic 90% proactive quota cutoff prevents hard billing or account freezes.
- Distributed persistence via Upstash Redis with automatic in-memory fallback.

### 3. PII Redaction
Before any user messages are forwarded to models that train on inputs (e.g., Gemini, OpenRouter), sensitive Indian PII is sanitized:
- **Aadhaar Numbers**: `\b\d{4}\s?\d{4}\s?\d{4}\b` -> `[AADHAAR_REDACTED]`
- **Permanent Account Numbers (PAN)**: `\b[A-Z]{5}[0-9]{4}[A-Z]{1}\b` -> `[PAN_REDACTED]`
- **Phone Numbers**: Indian mobile numbers (+91 / 0 / 10-digit) -> `[PHONE_REDACTED]`
- **Email Addresses** -> `[EMAIL_REDACTED]`
- **Vehicle Registration Numbers**: `[VEHICLE_REDACTED]`

### 4. Abuse & Rate Limits
- `/api/chat`: 20 messages per IP/session per hour
- `/api/stt`: 30 audio chunks per hour
- `/api/tts`: 40 sentences per hour
- Maximum input size: 4,000 characters

### 5. Dev-Only Monitoring Dashboard
Access the real-time AI provider status dashboard at:
`http://localhost:3000/admin/ai-status`
Shows configuration state, active/cooling status, daily requests, and quota limits for every AI provider.

---

## Getting Started

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
   Add any available API keys. Missing keys will be automatically bypassed.

3. **Run the development server**:
   ```bash
   npm run dev
   ```

4. **Open the platform**:
   - Landing page: [http://localhost:3000](http://localhost:3000)
   - Legal Intake Desk: [http://localhost:3000/ask](http://localhost:3000/ask)
   - Voice Consultation (Hindi direct): [http://localhost:3000/ask?lang=hi&voice=1](http://localhost:3000/ask?lang=hi&voice=1)
   - AI Health Monitor: [http://localhost:3000/admin/ai-status](http://localhost:3000/admin/ai-status)
