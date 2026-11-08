export interface LanguageInfo {
  code: string; // e.g. 'hi-IN'
  shortCode: string; // e.g. 'hi'
  iso639_1: string; // e.g. 'hi' for Groq Whisper
  nativeName: string; // e.g. 'हिंदी'
  englishName: string; // e.g. 'Hindi'
  dir: 'ltr' | 'rtl';
  stt: {
    webSpeech: boolean;
    groq: boolean;
    sarvam: boolean;
  };
  tts: {
    azure: boolean;
    sarvam: boolean;
    browser: boolean;
  };
  sarvamSpeaker?: string;
  groqLanguageCode: string;
}

export const SUPPORTED_LANGUAGES: LanguageInfo[] = [
  {
    code: 'en-IN',
    shortCode: 'en',
    iso639_1: 'en',
    nativeName: 'English (India)',
    englishName: 'English (India)',
    dir: 'ltr',
    stt: { webSpeech: true, groq: true, sarvam: true },
    tts: { azure: true, sarvam: true, browser: true },
    sarvamSpeaker: 'meera',
    groqLanguageCode: 'en',
  },
  {
    code: 'hi-IN',
    shortCode: 'hi',
    iso639_1: 'hi',
    nativeName: 'हिंदी',
    englishName: 'Hindi',
    dir: 'ltr',
    stt: { webSpeech: true, groq: true, sarvam: true },
    tts: { azure: true, sarvam: true, browser: true },
    sarvamSpeaker: 'shubh',
    groqLanguageCode: 'hi',
  },
  {
    code: 'bn-IN',
    shortCode: 'bn',
    iso639_1: 'bn',
    nativeName: 'বাংলা',
    englishName: 'Bengali',
    dir: 'ltr',
    stt: { webSpeech: true, groq: true, sarvam: true },
    tts: { azure: true, sarvam: true, browser: true },
    sarvamSpeaker: 'tanu',
    groqLanguageCode: 'bn',
  },
  {
    code: 'ta-IN',
    shortCode: 'ta',
    iso639_1: 'ta',
    nativeName: 'தமிழ்',
    englishName: 'Tamil',
    dir: 'ltr',
    stt: { webSpeech: true, groq: true, sarvam: true },
    tts: { azure: true, sarvam: true, browser: true },
    sarvamSpeaker: 'priya',
    groqLanguageCode: 'ta',
  },
  {
    code: 'te-IN',
    shortCode: 'te',
    iso639_1: 'te',
    nativeName: 'తెలుగు',
    englishName: 'Telugu',
    dir: 'ltr',
    stt: { webSpeech: true, groq: true, sarvam: true },
    tts: { azure: true, sarvam: true, browser: true },
    sarvamSpeaker: 'ananya',
    groqLanguageCode: 'te',
  },
  {
    code: 'mr-IN',
    shortCode: 'mr',
    iso639_1: 'mr',
    nativeName: 'मराठी',
    englishName: 'Marathi',
    dir: 'ltr',
    stt: { webSpeech: true, groq: true, sarvam: true },
    tts: { azure: true, sarvam: true, browser: true },
    sarvamSpeaker: 'kavya',
    groqLanguageCode: 'mr',
  },
  {
    code: 'gu-IN',
    shortCode: 'gu',
    iso639_1: 'gu',
    nativeName: 'ગુજરાતી',
    englishName: 'Gujarati',
    dir: 'ltr',
    stt: { webSpeech: true, groq: true, sarvam: true },
    tts: { azure: true, sarvam: true, browser: true },
    sarvamSpeaker: 'aditi',
    groqLanguageCode: 'gu',
  },
  {
    code: 'kn-IN',
    shortCode: 'kn',
    iso639_1: 'kn',
    nativeName: 'ಕನ್ನಡ',
    englishName: 'Kannada',
    dir: 'ltr',
    stt: { webSpeech: true, groq: true, sarvam: true },
    tts: { azure: true, sarvam: true, browser: true },
    sarvamSpeaker: 'deepa',
    groqLanguageCode: 'kn',
  },
  {
    code: 'ml-IN',
    shortCode: 'ml',
    iso639_1: 'ml',
    nativeName: 'മലയാളം',
    englishName: 'Malayalam',
    dir: 'ltr',
    stt: { webSpeech: true, groq: true, sarvam: true },
    tts: { azure: true, sarvam: true, browser: true },
    sarvamSpeaker: 'maya',
    groqLanguageCode: 'ml',
  },
  {
    code: 'pa-IN',
    shortCode: 'pa',
    iso639_1: 'pa',
    nativeName: 'ਪੰਜਾਬੀ',
    englishName: 'Punjabi',
    dir: 'ltr',
    stt: { webSpeech: true, groq: true, sarvam: true },
    tts: { azure: true, sarvam: true, browser: true },
    sarvamSpeaker: 'simran',
    groqLanguageCode: 'pa',
  },
  {
    code: 'or-IN',
    shortCode: 'or',
    iso639_1: 'or',
    nativeName: 'ଓଡ଼ିଆ',
    englishName: 'Odia',
    dir: 'ltr',
    stt: { webSpeech: true, groq: false, sarvam: true },
    tts: { azure: true, sarvam: true, browser: true },
    sarvamSpeaker: 'rupa',
    groqLanguageCode: 'or',
  },
  {
    code: 'ur-IN',
    shortCode: 'ur',
    iso639_1: 'ur',
    nativeName: 'اردو',
    englishName: 'Urdu',
    dir: 'rtl',
    stt: { webSpeech: true, groq: true, sarvam: true },
    tts: { azure: true, sarvam: true, browser: true },
    sarvamSpeaker: 'faizan',
    groqLanguageCode: 'ur',
  },
];

export const DEFAULT_LANGUAGE = 'hi-IN';

export function resolveLanguage(param?: string | null): LanguageInfo {
  if (!param) {
    return SUPPORTED_LANGUAGES.find((l) => l.code === DEFAULT_LANGUAGE)!;
  }

  const clean = param.trim().toLowerCase();

  // Match full code (e.g. 'hi-in')
  const exact = SUPPORTED_LANGUAGES.find((l) => l.code.toLowerCase() === clean);
  if (exact) return exact;

  // Match short code (e.g. 'hi', 'en', 'ta', 'bn')
  const byShort = SUPPORTED_LANGUAGES.find((l) => l.shortCode.toLowerCase() === clean);
  if (byShort) return byShort;

  // Match prefix
  const byPrefix = SUPPORTED_LANGUAGES.find((l) => clean.startsWith(l.shortCode.toLowerCase()));
  if (byPrefix) return byPrefix;

  return SUPPORTED_LANGUAGES.find((l) => l.code === DEFAULT_LANGUAGE)!;
}
