import { AI_CONFIG } from '../config';
import { TTSProvider } from '../types';
import { resolveLanguage } from '../../languages';

export const sarvamTTSProvider: TTSProvider = {
  name: 'Sarvam Bulbul',
  service: 'tts',
  trainsOnData: AI_CONFIG.tts.sarvam.trainsOnData,

  isConfigured: () => {
    const key = process.env.SARVAM_API_KEY;
    return !!(key && key.trim().length > 0);
  },

  synthesize: async (text: string, options) => {
    const key = process.env.SARVAM_API_KEY!;
    const langInfo = resolveLanguage(options.language);

    const speaker = langInfo.sarvamSpeaker || 'meera';

    const res = await fetch(`${AI_CONFIG.tts.sarvam.baseUrl}${AI_CONFIG.tts.sarvam.endpoint}`, {
      method: 'POST',
      headers: {
        'api-subscription-key': key,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        inputs: [text.trim()],
        target_language_code: langInfo.code,
        speaker: speaker,
        pitch: 0,
        pace: 1.0,
        loudness: 1.0,
        speech_sample_rate: 24000,
        enable_preprocessing: true,
        model: AI_CONFIG.tts.sarvam.model,
      }),
      signal: options.signal,
    });

    if (!res.ok) {
      const err = await res.text().catch(() => '');
      throw new Error(`[Sarvam TTS] HTTP ${res.status}: ${err || res.statusText}`);
    }

    const data = await res.json();
    const b64 = data.audios?.[0];
    if (!b64) {
      throw new Error('[Sarvam TTS] No audio returned in response');
    }

    const audioBuffer = Buffer.from(b64, 'base64');
    return {
      audioBuffer,
      contentType: 'audio/mpeg',
      characterCount: text.length,
    };
  },
};
