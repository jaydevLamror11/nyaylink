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
  return <section id="home" className="px-5 pb-8 pt-6 sm:px-8 lg:px-10 lg:pb-10 lg:pt-6">
    <div className="mx-auto mb-6 max-w-5xl text-center lg:mb-6">
      <p className="mb-3 text-eyebrow font-semibold uppercase text-bronze sm:text-[14px]">{say('Legal help, in your language', 'कानूनी सहायता, आपकी भाषा में')}</p>
      <h1 className="font-display text-[clamp(44px,5.2vw,76px)] leading-[1] tracking-[-0.04em] font-semibold"><span className="sr-only">{say('A clearer path to legal help.', 'कानूनी सहायता का एक स्पष्ट रास्ता।')}</span>{(locale==='hi'?['कानूनी सहायता का','एक स्पष्ट रास्ता।']:['A clearer path','to legal help.']).map((line,index)=><span key={line} aria-hidden className={`block ${styles.line}`} style={{animationDelay:`${index*80}ms`}}>{line}</span>)}</h1>
      <p className="mx-auto mt-3 max-w-4xl text-lead text-muted lg:mt-4 lg:text-[20px]">{say('Understand your options. Find an advocate. Take the next step.', 'अपने विकल्प समझें। अधिवक्ता खोजें। अगला कदम उठाएँ।')}</p>
      <div className="mx-auto mt-4 flex max-w-xl flex-col justify-center gap-3 sm:flex-row sm:gap-5 lg:mt-4">
        <Link href="/ask" className={buttonClass({className:'sm:min-w-[264px] lg:text-[18px]'})}>{say('Ask a legal question', 'कानूनी प्रश्न पूछें')}</Link>
        <Link href="/discover" className={buttonClass({variant:'secondary',className:'sm:min-w-[236px] lg:text-[18px]'})}>{say('Find an advocate', 'अधिवक्ता खोजें')}</Link>
      </div>
      <p className="mt-2 text-small text-muted sm:text-body">{say('Speak or type in Hindi, English and more', 'हिंदी, अंग्रेज़ी और अन्य भाषाओं में बोलें या लिखें')}</p>
    </div>
    <LandingPanel initialFrame={mosaicFrame} />
  </section>;
}
