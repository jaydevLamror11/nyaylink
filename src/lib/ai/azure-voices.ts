export interface AzureVoiceInfo {
  name: string; // e.g. "hi-IN-SwaraNeural"
  gender: 'Female' | 'Male' | string;
  locale: string; // e.g. "hi-IN"
  displayName: string;
}

interface LocaleVoicePair {
  female?: string;
  male?: string;
  fallback?: string;
}

// In-memory cache for dynamically discovered voices
let cachedVoicesByLocale: Map<string, LocaleVoicePair> | null = null;
let lastFetchTime = 0;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export async function initOrGetAzureVoices(
  region = process.env.AZURE_SPEECH_REGION,
  key = process.env.AZURE_SPEECH_KEY
): Promise<Map<string, LocaleVoicePair> | null> {
  if (!region || !key) return null;

  const now = Date.now();
  if (cachedVoicesByLocale && now - lastFetchTime < CACHE_TTL_MS) {
    return cachedVoicesByLocale;
  }

  try {
    const res = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/voices/list`, {
      method: 'GET',
      headers: {
        'Ocp-Apim-Subscription-Key': key,
        'User-Agent': 'NyayLink-LegalPortal',
      },
      next: { revalidate: 86400 },
    });

    if (!res.ok) {
      console.warn(`[Azure TTS] Failed to fetch voice list (${res.status} ${res.statusText})`);
      return cachedVoicesByLocale;
    }

    const voices = (await res.json()) as Array<{
      ShortName: string;
      Gender: string;
      Locale: string;
      VoiceType?: string;
      DisplayName?: string;
    }>;

    const map = new Map<string, LocaleVoicePair>();

    for (const v of voices) {
      const locale = v.Locale.toLowerCase();
      const isNeural = !v.VoiceType || v.VoiceType.toLowerCase() === 'neural';
      if (!isNeural) continue;

      const existing = map.get(locale) || {};
      const gender = v.Gender?.toLowerCase();

      if (gender === 'female' && !existing.female) {
        existing.female = v.ShortName;
      } else if (gender === 'male' && !existing.male) {
        existing.male = v.ShortName;
      }

      if (!existing.fallback) {
        existing.fallback = v.ShortName;
      }

      map.set(locale, existing);
    }

    cachedVoicesByLocale = map;
    lastFetchTime = now;
    console.log(`[Azure TTS] Loaded dynamic neural voice list: ${map.size} locales indexed.`);
    return map;
  } catch (err) {
    console.warn('[Azure TTS] Error discovering voices list:', err);
    return cachedVoicesByLocale;
  }
}

export async function getAzureVoiceForLocale(
  locale: string,
  preferredGender: 'Female' | 'Male' = 'Female'
): Promise<string | null> {
  const map = await initOrGetAzureVoices();
  if (!map) return null;

  const normalized = locale.toLowerCase();
  const pair = map.get(normalized) || map.get(normalized.split('-')[0]);
  if (!pair) return null;

  if (preferredGender === 'Female') {
    return pair.female || pair.male || pair.fallback || null;
  }
  return pair.male || pair.female || pair.fallback || null;
}
