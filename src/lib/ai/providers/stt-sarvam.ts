import { AI_CONFIG } from '../config';
import { STTProvider } from '../types';
import { resolveLanguage } from '../../languages';

export const sarvamSTTProvider: STTProvider = {
  name: 'Sarvam Saaras',
  service: 'stt',
  trainsOnData: AI_CONFIG.stt.sarvam.trainsOnData,

  isConfigured: () => {
    const key = process.env.SARVAM_API_KEY;
    return !!(key && key.trim().length > 0);
  },

  transcribe: async (audioBuffer: Buffer | Blob, options) => {
    const apiKey = process.env.SARVAM_API_KEY!;
    const langInfo = resolveLanguage(options.language);

    const formData = new FormData();
    const blob =
      audioBuffer instanceof Blob
        ? audioBuffer
        : new Blob([new Uint8Array(audioBuffer)], { type: options.mimeType || 'audio/webm' });

    formData.append('file', blob, 'audio.webm');
    formData.append('model', AI_CONFIG.stt.sarvam.model);
    formData.append('mode', 'transcribe');
    formData.append('language_code', langInfo.code);

    const res = await fetch(`${AI_CONFIG.stt.sarvam.baseUrl}${AI_CONFIG.stt.sarvam.endpoint}`, {
      method: 'POST',
      headers: {
        'api-subscription-key': apiKey,
      },
      body: formData,
      signal: options.signal,
    });

    if (!res.ok) {
      const err = await res.text().catch(() => '');
      throw new Error(`[Sarvam STT] HTTP ${res.status}: ${err || res.statusText}`);
    }

    const data = await res.json();
    return {
      text: (data.transcript || data.text || '').trim(),
    };
  },
};
