import { AI_CONFIG } from '../config';
import { STTProvider } from '../types';
import { resolveLanguage } from '../../languages';

export const groqSTTProvider: STTProvider = {
  name: 'Groq Whisper',
  service: 'stt',
  trainsOnData: AI_CONFIG.stt.groq.trainsOnData,

  isConfigured: () => {
    const key = process.env.GROQ_API_KEY;
    return !!(key && key.trim().length > 0);
  },

  transcribe: async (audioBuffer: Buffer | Blob, options) => {
    const apiKey = process.env.GROQ_API_KEY!;
    const langInfo = resolveLanguage(options.language);

    // Groq requires an audio file in FormData
    const formData = new FormData();
    const blob =
      audioBuffer instanceof Blob
        ? audioBuffer
        : new Blob([new Uint8Array(audioBuffer)], { type: options.mimeType || 'audio/webm' });

    formData.append('file', blob, 'audio.webm');
    formData.append('model', AI_CONFIG.stt.groq.model);
    formData.append('response_format', 'json');

    // ALWAYS pass language code so output is in correct Indic script
    if (langInfo.groqLanguageCode) {
      formData.append('language', langInfo.groqLanguageCode);
    }

    const res = await fetch(`${AI_CONFIG.stt.groq.baseUrl}/audio/transcriptions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: formData,
      signal: options.signal,
    });

    if (!res.ok) {
      const err = await res.text().catch(() => '');
      throw new Error(`[Groq STT] HTTP ${res.status}: ${err || res.statusText}`);
    }

    const data = await res.json();
    return {
      text: (data.text || '').trim(),
      durationSeconds: typeof data.duration === 'number' ? data.duration : undefined,
    };
  },
};
