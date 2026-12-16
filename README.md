# NyayLink (न्यायलिंक) — India's Legal Access Platform

> Team project. Original repository: [rushanadv/nyaylink-pt-3](https://github.com/rushanadv/nyaylink-pt-3), where I'm a contributor. This copy keeps the full commit history.

NyayLink helps people in India describe a legal problem, receive plain-language general information, and find a relevant verified advocate. It provides general information, not legal advice, and does not endorse advocates.

## AI intake architecture

The `/ask` interface calls FastAPI through `src/lib/api/ai.ts`. Provider keys live only in `backend/.env` or the backend deployment environment. The former Next.js `/api/chat`, `/api/stt` and `/api/tts` routes have been removed.

```mermaid
flowchart LR
  A[Voice + live browser transcript] --> B[One recording on Stop]
  B --> C[FastAPI STT]
  C --> D[Review and edit transcript]
  D --> E[FastAPI chat SSE]
  E --> F[Visible reply + validated intake]
  F --> G[Relevant advocate directory]
  F --> H[Listen: sentence TTS or browser speech]
```

- Chat: ordered, configurable Groq models. The evaluation-backed default is `openai/gpt-oss-120b,qwen/qwen3.8-27b,openai/gpt-oss-20b`. An optional Sarvam chat adapter is disabled by default.
- STT: Sarvam `saaras:v4` → Groq `whisper-large-v3` → the browser transcript if both fail. Chrome Web Speech runs alongside one MediaRecorder clip. Before a single upload, the browser converts that clip to mono 16 kHz PCM WAV so the API can validate real duration and size. No partial-container uploads and no stored audio.
- TTS: Sarvam `bulbul:v3` → HTTP 204 and browser speechSynthesis. Only Listen starts playback; the next sentence is prefetched once. Models are configurable.
- Failover: Retry-After or 60-second exponential cooldowns up to 15 minutes, stored in Upstash. Sarvam credit exhaustion pauses every Sarvam service for 24 hours, or until an admin resets it. No cost/budget tracking.
- Privacy: no transcript rows without default-off saving consent. Unsaved sessions use bounded process memory for one idle hour; saved chats expire after 30 days. Turning off saving deletes persisted turns. Audio is never stored. Common PII is minimised before external text inference; this is not comprehensive anonymisation.
- Sarvam's citizen-data gate stays off until an owner confirms that **Settings → Organisation → General → Model training** is disabled. This is separate from workspace retention settings. A provider key alone does not establish a training opt-out.
- Limits: each anonymous session and trusted client IP independently receives 20 chat, 30 STT and 40 TTS requests per hour. Input is capped at 4,000 characters. Sarvam receives at most 600 STT seconds and 20 TTS sentences per anonymous session per IST day, then fallbacks are used.
- `/admin/ai-status` requires a signed-in admin whose email remains allow-listed, including in development. It shows models, availability, cooldowns, today's counts, the Sarvam exhaustion flag and an authorised reset control.

Supported intake languages: English, हिंदी, বাংলা, தமிழ், తెలుగు, मराठी, ગુજરાતી, ಕನ್ನಡ, മലയാളം, ਪੰਜਾਬੀ, ଓଡ଼ିଆ and اردو (RTL). The selected locale is preserved through intake and matching.

## Local setup

Install the locked frontend dependencies with `npm ci`. Copy `.env.example` to `.env.local` only if it does not already exist. Set the API URL to `http://localhost:8000`, mocks to `false`, and the Google client ID. `INTERNAL_API_SECRET` must match the backend and must never be public. All AI credentials and Redis settings now belong in the backend.

Follow [backend setup](backend/README.md) for Python 3.13, a throwaway local PostgreSQL cluster, migrations and the complete environment list. Never run tests against Neon. The DEV Neon branch may be used for one final smoke test only; this implementation used local Postgres throughout.

Run uvicorn from `backend/` on port 8000, overriding **both** database URLs to the throwaway local database. Run the frontend in a separate terminal:

```bash
npm run dev -- --port 3000
```

Open [the intake desk](http://localhost:3000/ask), or [AI status](http://localhost:3000/admin/ai-status) after admin sign-in. See [AGENTS.md](AGENTS.md) for product rules and the REST/SSE contract.

## Verification and review

- [Verification report](docs/ai-stage-3-verification.md)
- [12-question, three-model evaluation](docs/llm-eval.md)
- [Hindi/Hinglish speech comparison](docs/speech-eval.md)
- [Privacy Policy draft for owner review](docs/privacy-ai-draft.md) — not published
- [Remaining lint warnings](docs/LINT-TODO.md)

Checks: `npx tsc --noEmit`, `npm run lint`, `npm run test:ai`, `npm run test:tz`, `npm run test:cache`, `npm run build`, `bash scripts/check-no-internal-urls.sh`, and the backend pytest suite against disposable local Postgres. Fake providers are used in automated tests; evaluation scripts separately contact real APIs with synthetic inputs. Valid JSON does not establish legal accuracy: the evaluation report records language and legal wording defects that require review before a broader rollout.

## License

The [MIT license](LICENSE) covers NyayLink’s original source code only where the project has authority to license it.

The NyayLink name, logo, and other brand assets are outside the MIT grant. The imported advocate roster and portraits, personal data, and user-uploaded documents are also excluded. Third-party components and assets retain their original terms. See [Third-party notices](THIRD_PARTY_NOTICES.md).
