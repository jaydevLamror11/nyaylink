'use client';

import { useState, useRef } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { ArrowRight, Mic } from 'lucide-react';
import { Modal } from '@/components/primitives/Modal';
import { buttonClass } from '@/components/primitives/styles';
import { useLocale } from '@/lib/i18n/locale';
import { SUPPORTED_LANGUAGES } from '@/lib/languages';
import { putLandingDraft } from '@/lib/ai/landing-draft';

const LandingVoice = dynamic(() => import('./LandingVoice'), { ssr: false });

export function QuestionBox() {
  const { locale } = useLocale();
  const say = (en: string, hi: string) => locale === 'hi' ? hi : en;
  const [question, setQuestion] = useState('');
  const [chosenLanguage, setChosenLanguage] = useState<string | null>(null);
  const language = chosenLanguage ?? (locale === 'hi' ? 'hi-IN' : 'en-IN');
  const [voiceOpen, setVoiceOpen] = useState(false);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const router = useRouter();
  const review = () => {
    if (!putLandingDraft(question, language)) { textarea.current?.focus(); return; }
    router.push(`/ask?lang=${language.split('-')[0]}`);
  };
  return <>
    <form onSubmit={event => { event.preventDefault(); review(); }} className="flex min-h-[204px] flex-col rounded-sheet border border-field bg-raised p-4 sm:min-h-[208px] sm:p-5">
      <label htmlFor="landing-question" className="sr-only">{say('Your legal question', 'आपका कानूनी प्रश्न')}</label>
      <textarea ref={textarea} id="landing-question" value={question} onChange={event => setQuestion(event.target.value)} maxLength={4000} rows={2}
        placeholder={say('Tell us what happened, in your own words…', 'अपने शब्दों में बताइए, क्या हुआ…')} dir={language === 'ur-IN' ? 'rtl' : 'ltr'}
        onKeyDown={event => { if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); review(); } }}
        className="min-h-[88px] w-full resize-y rounded-control bg-transparent text-[20px] leading-relaxed text-ink placeholder:text-muted sm:text-[24px]" aria-describedby="landing-review-note" />
      <div className="mt-auto flex flex-wrap items-center gap-3 pt-3">
        <button type="button" onClick={() => setVoiceOpen(true)} aria-label={say('Speak your question', 'अपना प्रश्न बोलें')} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-sage text-forest hover:bg-sage-deep"><Mic className="h-6 w-6" aria-hidden /></button>
        <div className="min-w-0 flex-1 border-l border-line pl-3 sm:max-w-[148px]">
          <label htmlFor="landing-language" className="sr-only">{say('Question language', 'प्रश्न की भाषा')}</label>
          <select id="landing-language" value={language} onChange={event => setChosenLanguage(event.target.value)} className="h-11 w-full rounded-control border border-field bg-raised px-2 text-small text-ink">{SUPPORTED_LANGUAGES.map(item => <option key={item.code} value={item.code}>{item.shortCode === 'en' ? 'English' : item.nativeName}</option>)}</select>
        </div>
        <button type="submit" className={buttonClass({size:'md',className:'w-full sm:ml-auto sm:w-auto'})}>{say('Review your question', 'अपना प्रश्न जाँचें')}<ArrowRight className="h-4 w-4" aria-hidden /></button>
      </div>
    </form>
    <p id="landing-review-note" className="mt-3 text-caption text-muted">{say('No account needed. Review your words before sending.', 'खाता ज़रूरी नहीं। भेजने से पहले अपने शब्द जाँचें।')}</p>
    {voiceOpen && <Modal title={say('Speak in your language', 'अपनी भाषा में बोलें')} onClose={() => setVoiceOpen(false)}><LandingVoice language={language} onComplete={text => { setQuestion(text); setVoiceOpen(false); }} /></Modal>}
  </>;
}
