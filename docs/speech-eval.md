# Synthetic speech evaluation

Run: 2026-11-14T10:19:05+05:30

Sample: 7 seconds, mono 16 kHz PCM WAV; SHA-256 `7f7fe6a43b53df9ec32ff089766f822b7288d4baa1ed3115825a7f89db149aac`. Synthetic speech generated locally by macOS Lekha; no citizen data.

Reference: मेरे मकान मालिक ने rent agreement के बाद भी deposit वापस नहीं किया। मुझे क्या करना चाहिए?

| Provider / model | Status | Latency | Transcript | WER |
| --- | --- | ---: | --- | ---: |
| sarvam/saaras:v3 | success | 1.62s | मेरे मकान मालिक ने रेंट एग्रीमेंट के बाद भी डिपॉजिट वापस नहीं किया। मुझे क्या करना चाहिए? | 17.6% |
| sarvam/saaras:v4 | success | 0.54s | मेरे मकान मालिक ने रेंट एग्रीमेंट के बाद भी डिपॉजिट वापस नहीं किया। मुझे क्या करना चाहिए? | 17.6% |
| groq/whisper-large-v3 | success | 0.56s | मेरे मकान मालिक ने rent agreement के बाद भी deposit वापस नहीं किया. मुझे क्या करना चाहिए? | 0.0% |

## One Hindi sentence via Sarvam TTS

Text: यह सामान्य कानूनी जानकारी है। किराए का समझौता और भुगतान की रसीदें संभालकर रखें।

Success: `bulbul:v3`, 1.38s, 155692 WAV bytes. Audio kept only in a temporary local evaluation artifact, never application storage.

WER is a literal word-error metric: transliteration/normalisation differences in Hinglish can inflate it. A synthetic TTS sample does not establish recognition quality for human accents or noisy recordings.

Default: configurable `saaras:v4`; `mode=transcribe` is sent only for v3. TTS defaults to configurable `bulbul:v3` with the `text` request field; no audio is persisted by the application.

Sources: [Sarvam STT REST](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe), [Sarvam TTS REST](https://docs.sarvam.ai/api-reference/text-to-speech/convert).

Current-contract recheck: `language_code=hi-IN`, `text`, `bulbul:v3` returned 163884 WAV bytes in 1.84s. No legacy `inputs` or `target_language_code` field is used.
