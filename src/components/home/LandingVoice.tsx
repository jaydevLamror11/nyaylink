'use client';
import { VoiceInput } from '@/components/ask/VoiceInput';
import { resolveLanguage } from '@/lib/languages';
import { getAskStrings } from '@/lib/i18n/ask';
/** Loaded only after a microphone click; the existing recording, consent and STT path stays intact. */
export default function LandingVoice({ language, onComplete }: { language: string; onComplete: (text: string) => void }) {
  const selected = resolveLanguage(language);
  return <div className="p-5 sm:p-8"><VoiceInput language={selected} i18n={getAskStrings(selected.code)} onTranscriptComplete={onComplete} /></div>;
}
