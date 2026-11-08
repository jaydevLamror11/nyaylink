import { AI_CONFIG } from '../config';
import { TTSProvider } from '../types';
import { getAzureVoiceForLocale } from '../azure-voices';
import { resolveLanguage } from '../../languages';

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const azureTTSProvider: TTSProvider = {
  name: 'Azure Speech',
  service: 'tts',
  trainsOnData: AI_CONFIG.tts.azure.trainsOnData,

  isConfigured: () => {
    const key = process.env.AZURE_SPEECH_KEY;
    const region = process.env.AZURE_SPEECH_REGION;
    return !!(key && key.trim().length > 0 && region && region.trim().length > 0);
  },

  synthesize: async (text: string, options) => {
    const key = process.env.AZURE_SPEECH_KEY!;
    const region = process.env.AZURE_SPEECH_REGION!;
    const langInfo = resolveLanguage(options.language);

    // Pick dynamic neural voice automatically (never hardcoded)
    const voiceName = await getAzureVoiceForLocale(langInfo.code, options.gender || 'Female');
    if (!voiceName) {
      throw new Error(`[Azure TTS] No neural voice found for locale ${langInfo.code}`);
    }

    const cleanText = escapeXml(text.trim());
    const ssml = `
      <speak version='1.0' xml:lang='${langInfo.code}'>
        <voice xml:lang='${langInfo.code}' name='${voiceName}'>
          ${cleanText}
        </voice>
      </speak>
    `.trim();

    const res = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': key,
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'audio-16khz-32kbitrate-mono-mp3',
        'User-Agent': 'NyayLink-LegalPortal',
      },
      body: ssml,
      signal: options.signal,
    });

    if (!res.ok) {
      const err = await res.text().catch(() => '');
      throw new Error(`[Azure TTS] HTTP ${res.status}: ${err || res.statusText}`);
    }

    const arrayBuffer = await res.arrayBuffer();
    return {
      audioBuffer: Buffer.from(arrayBuffer),
      contentType: 'audio/mpeg',
      characterCount: text.length,
    };
  },
};
