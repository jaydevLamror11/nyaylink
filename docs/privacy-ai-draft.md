# Proposed AI privacy changes — owner review required

Draft dated 14 November 2026. This file does not change or publish the current Privacy Policy.

## Suggested public wording

### Using the AI intake desk

You can use NyayLink's AI intake desk without creating an account. It provides general information, not legal advice, and does not replace an advocate. Avoid including unnecessary names, contact details, identity numbers or other sensitive details in your question.

Your messages and voice are processed by AI services (Groq, Sarvam, and Google's speech recognition in Chrome) to answer you. We don't store them unless you choose to save the conversation.

When you speak, Chrome's speech recognition may send audio to Google to show a live transcript. NyayLink also records one short clip in browser memory. After you stop, NyayLink sends the complete recording through its API to Sarvam for transcription when available, with Groq Whisper as a fallback. If the speech providers are unavailable, the browser transcript remains available. You can review and edit the transcript before sending your question.

When you send a question, Groq processes your message and a limited recent conversation history to generate a reply. An optional Sarvam chat fallback may be enabled. NyayLink applies best-effort redaction to common identity and contact numbers and email addresses before external text inference; this cannot remove every personal detail or redact spoken audio. When you choose Listen, Sarvam may generate speech from one sentence at a time; otherwise your browser's speech synthesis is used. Replies are never played automatically.

### Saving, retention and deletion

“Save this conversation to my case” is off by default. Without saving, NyayLink holds the conversation only in temporary server memory for the active session. It expires after one idle hour and is lost when that worker restarts. An httpOnly anonymous session cookie controls access and supports abuse limits. Application audio is never written to a database, file store or upload directory, regardless of whether saving is enabled.

If you choose to save, NyayLink stores the conversation text, language and intake assessment for up to 30 days from initial saving. Signed-in conversations are linked to your account. You can return to them through My cases. Anonymous saved conversations remain accessible only through the original browser session until associated with an account. Turning off saving deletes NyayLink's persisted conversation and turns immediately; the active session may continue temporarily in memory. Delete conversation removes both persisted and active copies. Expired saved conversations are inaccessible and are physically removed by the daily cleanup job. Copies in encrypted disaster-recovery backups follow the separate backup-retention policy; they are not used to serve conversations.

### Finding an advocate and sharing a summary

Choosing “Find a matching advocate” saves the intake assessment in this browser tab's session storage for the directory and booking form. This does not save the transcript to your account or share it with an advocate. When you request a consultation, sharing your contact details and sharing the AI summary remain separate consent choices. Only the summary is shared when you choose that option; it does not include the conversation transcript or recording. Citizen contact details remain hidden from the advocate until the request is accepted.

### Service providers and operational information

NyayLink enables Sarvam for citizen content only after its owner confirms that the organisation's Model training setting is disabled. Provider availability depends on their service limits; browser or provider fallbacks may be used. Groq and Sarvam have their own processing, retention, security and location terms. Our application no-store choice does not itself configure or override those terms, and cannot govern Google's Chrome speech recognition or your device's speech services.

NyayLink records provider/model, status, latency and request counts to operate the service. It does not log question text, transcripts or audio. Redis stores cooldowns and abuse-limit metadata using hashed identifiers, not conversation content. Infrastructure and the AI providers may retain separate service metadata under their own policies.

## Owner review before publication

- Verify **Settings → Organisation → General → Model training** is off for the organisation serving the Sarvam API key; set backend `SARVAM_TRAINING_OPT_OUT_CONFIRMED=true` only after verification. The independent Sarvam API retention setting is under **Workspace → Data retention**; confirm the selected duration and any contractual controls. Do not describe those two settings as the same toggle.
- Confirm the Groq organisation's data controls, including whether optional sharing and abuse-monitoring retention are disabled. Record the actual settings and relevant provider agreements internally.
- Review cross-border processing, provider locations, contact/grievance details and existing encrypted backup retention with the owner before integrating this draft into the live policy. Do not promise provider-wide zero retention or legal compliance based on application behavior alone.
- Localise the final approved notice and policy consistently across the supported site languages. The intake notice currently has English and Hindi wording; rate-limit errors support all 12 intake languages.

Sources reviewed: [Groq data controls](https://console.groq.com/docs/your-data), [Sarvam privacy policy](https://www.sarvam.ai/privacy-policy), [Sarvam platform FAQ](https://docs.sarvam.ai/api/platform/faq), [Sarvam STT REST](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe).
