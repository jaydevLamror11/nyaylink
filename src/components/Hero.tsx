'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import styles from '@/components/home/LandingHeadline.module.css';
import { buttonClass } from '@/components/primitives/styles';
import { useLocale } from '@/lib/i18n/locale';
import { LandingPanel } from '@/components/home/LandingPanel';

export function Hero({ mosaicFrame }: { mosaicFrame?: ReactNode }) {
  const { locale } = useLocale();
  const say = (en: string, hi: string) => locale === 'hi' ? hi : en;
  return <section id="home" className="px-5 pb-12 pt-9 sm:px-8 lg:px-10 lg:pb-16 lg:pt-8">
    <div className="mx-auto mb-9 max-w-5xl text-center lg:mb-9">
      <p className="mb-5 text-eyebrow font-semibold uppercase text-bronze sm:text-[14px]">{say('Legal help, in your language', 'कानूनी सहायता, आपकी भाषा में')}</p>
      <h1 className="font-display text-display font-semibold"><span className="sr-only">{say('A clearer path to legal help.', 'कानूनी सहायता का एक स्पष्ट रास्ता।')}</span>{(locale==='hi'?['कानूनी सहायता का','एक स्पष्ट रास्ता।']:['A clearer path','to legal help.']).map((line,index)=><span key={line} aria-hidden className={`block ${styles.line}`} style={{animationDelay:`${index*80}ms`}}>{line}</span>)}</h1>
      <p className="mx-auto mt-5 max-w-4xl text-lead text-muted lg:mt-6 lg:text-[22px]">{say('Understand your options. Find an advocate. Take the next step.', 'अपने विकल्प समझें। अधिवक्ता खोजें। अगला कदम उठाएँ।')}</p>
      <div className="mx-auto mt-6 flex max-w-xl flex-col justify-center gap-3 sm:flex-row sm:gap-5 lg:mt-7">
        <Link href="/ask" className={buttonClass({className:'sm:min-w-[264px] lg:text-[18px]'})}>{say('Ask a legal question', 'कानूनी प्रश्न पूछें')}</Link>
        <Link href="/discover" className={buttonClass({variant:'secondary',className:'sm:min-w-[236px] lg:text-[18px]'})}>{say('Find an advocate', 'अधिवक्ता खोजें')}</Link>
      </div>
      <p className="mt-3 text-small text-muted sm:text-body">{say('Speak or type in Hindi, English and more', 'हिंदी, अंग्रेज़ी और अन्य भाषाओं में बोलें या लिखें')}</p>
    </div>
    <LandingPanel initialFrame={mosaicFrame} />
  </section>;
}
