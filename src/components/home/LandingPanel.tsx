'use client';

import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { ArrowRight, CalendarDays, Check, FileText, Languages, LockKeyhole } from 'lucide-react';
import { Mosaic } from '@/components/mosaic/Mosaic';
import { buttonClass } from '@/components/primitives/styles';
import { useLocale } from '@/lib/i18n/locale';
import { QuestionBox } from './QuestionBox';

const HoverIllustration = dynamic(() => import('@/components/design/HoverIllustration').then(module => module.HoverIllustration));

export function LandingPanel({ initialFrame }: { initialFrame?: ReactNode }) {
  const { locale } = useLocale();
  const say = (en: string, hi: string) => locale === 'hi' ? hi : en;
  const [selected, setSelected] = useState<0|1|2>(0);
  const tabs = useRef<Array<HTMLButtonElement|null>>([]);
  const labels = [say('Ask in your language', 'अपनी भाषा में पूछें'), say('Find an advocate', 'अधिवक्ता खोजें'), say('Your case, organised', 'आपका मामला, व्यवस्थित')];
  const activate = (event: KeyboardEvent, index: number) => {
    const next = event.key === 'ArrowRight' ? (index+1)%3 : event.key === 'ArrowLeft' ? (index+2)%3 : event.key === 'Home' ? 0 : event.key === 'End' ? 2 : null;
    if (next === null) return;
    event.preventDefault(); setSelected(next as 0|1|2); tabs.current[next]?.focus();
  };
  return <section aria-label={say('Start with NyayLink', 'NyayLink से शुरुआत करें')} className="mx-auto max-w-wide overflow-hidden rounded-sheet border border-line-strong bg-raised shadow-paper">
    <div role="tablist" aria-label={say('Choose your next step', 'अपना अगला कदम चुनें')} className="flex gap-1 overflow-x-auto border-b border-line p-3 sm:gap-3 sm:px-6">
      {labels.map((label,index) => <button key={index} ref={node=>{tabs.current[index]=node;}} role="tab" type="button" id={`journey-tab-${index}`} aria-selected={selected===index} aria-controls={`journey-panel-${index}`} tabIndex={selected===index?0:-1} onClick={()=>setSelected(index as 0|1|2)} onKeyDown={event=>activate(event,index)} className={`min-h-11 shrink-0 rounded-control px-4 text-small font-medium transition-colors sm:px-6 sm:text-[18px] ${selected===index?'bg-forest text-on-accent':'text-ink hover:bg-sage'}`}>{label}</button>)}
    </div>
    <div className="grid items-stretch md:grid-cols-[42%_58%]">
      <div className="relative min-w-0 overflow-hidden bg-paper p-0 h-[220px] md:h-auto"><Mosaic variant="paths" priority staticFrame={initialFrame} scene={selected} wordReveal={false} className="!rounded-none !aspect-auto h-full min-h-[220px]" /></div>
      <div className="min-w-0 p-5 sm:p-6 lg:px-9 lg:py-5">
        <div role="tabpanel" id="journey-panel-0" aria-labelledby="journey-tab-0" hidden={selected!==0} tabIndex={0} className="rounded-control">
          <h2 className="mb-4 font-display text-[clamp(34px,2.7vw,40px)] leading-tight font-semibold">{say('Start with your question', 'अपने प्रश्न से शुरू करें')}</h2><QuestionBox />
        </div>
        <div role="tabpanel" id="journey-panel-1" aria-labelledby="journey-tab-1" hidden={selected!==1} tabIndex={0} className="rounded-control">
          <h2 className="font-display text-h2 font-semibold">{say('Find the right kind of help.', 'सही तरह की सहायता पाएँ।')}</h2>
          <p className="mt-3 max-w-lg text-body text-muted">{say('Browse by legal need, language and location. See why an advocate matches, with an indicative fee before you request a consultation.', 'कानूनी ज़रूरत, भाषा और स्थान के आधार पर देखें। परामर्श का अनुरोध करने से पहले मिलान का कारण और अनुमानित शुल्क जानें।')}</p>
          <ul className="my-5 flex flex-wrap gap-x-5 gap-y-3 text-small text-forest"><li className="flex items-center gap-2"><Check className="h-4 w-4" aria-hidden />{say('Enrollment verified', 'नामांकन सत्यापित')}</li><li className="flex items-center gap-2"><Languages className="h-4 w-4" aria-hidden />{say('Your language', 'आपकी भाषा')}</li></ul>
          <Link href="/discover" className={buttonClass({size:'md'})}>{say('Explore the directory', 'निर्देशिका देखें')}<ArrowRight className="h-4 w-4" aria-hidden /></Link>
          <p className="mt-3 text-caption text-muted">{say('A neutral directory. Position is never sold. Final fees are agreed with the advocate.', 'एक निष्पक्ष निर्देशिका। स्थान बेचा नहीं जाता। अंतिम शुल्क अधिवक्ता से तय होता है।')}</p>
        </div>
        <div role="tabpanel" id="journey-panel-2" aria-labelledby="journey-tab-2" hidden={selected!==2} tabIndex={0} className="rounded-control">
          <div className="flex items-start justify-between gap-4"><h2 className="max-w-[14ch] font-display text-h2 font-semibold">{say('A place for your next steps.', 'आपके अगले कदमों की जगह।')}</h2>{selected===2 && <HoverIllustration variant="folder" className="hidden lg:block" />}</div>
          <p className="mt-3 text-body text-muted">{say('Keep bookings, documents and the conversations you choose to save together in your account.', 'बुकिंग, दस्तावेज़ और जिन बातचीतों को आप सेव करना चाहें, उन्हें अपने खाते में साथ रखें।')}</p>
          <div className="my-5 flex flex-wrap gap-x-5 gap-y-2 text-small text-forest">{[[FileText,say('Documents','दस्तावेज़')],[CalendarDays,say('Bookings','बुकिंग')],[LockKeyhole,say('Your control','आपका नियंत्रण')]].map(([Icon,label])=>{const I=Icon as typeof FileText;return <span key={String(label)} className="flex items-center gap-2"><I className="h-4 w-4" aria-hidden />{String(label)}</span>;})}</div>
          <Link href="/my-cases" className={buttonClass({size:'md'})}>{say('Open my cases', 'मेरे मामले खोलें')}<ArrowRight className="h-4 w-4" aria-hidden /></Link>
        </div>
      </div>
    </div>
  </section>;
}
