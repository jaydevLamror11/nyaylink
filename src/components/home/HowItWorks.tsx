'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { ArrowRight, AudioLines, Check, Landmark, MessagesSquare, Shield, UsersRound } from 'lucide-react';
import { useLocale } from '@/lib/i18n/locale';
import styles from './HowItWorks.module.css';

/** The artwork pins with CSS; ScrollTrigger only changes the emphasis, never document flow. */
export function HowItWorks() {
  const { locale } = useLocale();
  const say = (en: string, hi: string) => locale === 'hi' ? hi : en;
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;
    const hints = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    if (!window.matchMedia('(min-width: 1024px) and (prefers-reduced-motion: no-preference)').matches) return;
    if (hints.connection?.saveData || navigator.hardwareConcurrency <= 4 || (hints.deviceMemory !== undefined && hints.deviceMemory <= 4)) return;
    let disposed = false;
    let revert: (() => void) | undefined;
    const mount = async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
      if (disposed) return;
      gsap.registerPlugin(ScrollTrigger);
      const media = gsap.matchMedia();
      media.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        root.dataset.storyEnhanced = 'true';
        const triggers = [...root.querySelectorAll<HTMLElement>('[data-story-step]')].map((step, index) => ScrollTrigger.create({
          trigger: step,
          start: 'top 56%',
          end: 'bottom 56%',
          onEnter: () => { root.dataset.storyActive = String(index); },
          onEnterBack: () => { root.dataset.storyActive = String(index); },
        }));
        return () => {
          triggers.forEach((trigger) => trigger.kill());
          delete root.dataset.storyEnhanced;
          root.dataset.storyActive = '0';
        };
      });
      revert = () => media.revert();
    };
    // Import only when the story approaches the viewport; hero paint does not wait for GSAP.
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      void mount().catch(() => undefined);
    }, { rootMargin: '240px' });
    observer.observe(root);
    return () => { disposed = true; observer.disconnect(); revert?.(); };
  }, []);

  const steps = [
    { icon: AudioLines, title: say('Start with your words.', 'अपनी बात से शुरू करें।'), body: say('Speak or type in the language you are comfortable with. You can ask without creating an account.', 'जिस भाषा में आप सहज हैं, उसमें बोलें या लिखें। बिना खाता बनाए भी प्रश्न पूछ सकते हैं।'), aside: say('Speak →', 'बोलें →') },
    { icon: MessagesSquare, title: say('Make sense of what happened.', 'जो हुआ, उसे समझें।'), body: say('Review your words, fill in the important details, and get a plain-language explanation of your options.', 'अपनी बात जाँचें, ज़रूरी विवरण जोड़ें और अपने विकल्प सरल भाषा में समझें।'), aside: say('Understood →', 'समझें →') },
    { icon: Check, title: say('Find the right next step.', 'सही अगला कदम पाएँ।'), body: say('Your situation may call for an advocate, free legal aid, or the police. Understand where to turn and what to take with you.', 'आपकी स्थिति में अधिवक्ता, निःशुल्क कानूनी सहायता या पुलिस की ज़रूरत हो सकती है। जानें कि कहाँ जाएँ और क्या साथ ले जाएँ।'), aside: say('Routed', 'सही मदद तक') },
  ];

  return (
    <section ref={rootRef} id="how-it-works" data-story-active="0" className={`${styles.story} scroll-mt-28 border-t border-line py-section`} aria-labelledby="how-it-works-title">
      <div className="mx-auto max-w-page px-5 sm:px-8">
        <div className="mb-10 max-w-2xl lg:mb-16">
          <p className="mb-4 text-eyebrow font-semibold uppercase text-bronze">{say('How it works', 'यह कैसे काम करता है')}</p>
          <h2 id="how-it-works-title" className="font-display text-h2 font-semibold">{say('From your words to your next step.', 'आपकी बात से आपके अगले कदम तक।')}</h2>
          <p className="mt-4 text-lead text-muted">{say('A little clarity can make the way forward easier.', 'थोड़ी स्पष्टता से आगे का रास्ता आसान हो सकता है।')}</p>
        </div>
        <div className="grid items-start gap-10 lg:grid-cols-[.9fr_1.1fr] lg:gap-20">
          <ol className={`${styles.steps} order-2 lg:order-1`}>
            {steps.map(({ icon: Icon, title, body, aside }, index) => (
              <li key={index} data-story-step={index} className={styles.step}>
                <div className="flex items-start gap-5">
                  <span aria-hidden="true" className={`${styles.stepIcon} flex h-12 w-12 shrink-0 items-center justify-center rounded-tile border border-line-strong bg-raised text-forest`}><Icon className="h-5 w-5" /></span>
                  <div className="min-w-0 pt-1">
                    <p className="mb-3 text-caption font-medium text-bronze">{aside}</p>
                    <h3 className="font-display text-h3 font-semibold">{title}</h3>
                    <p className="mt-4 max-w-[38ch] text-body text-muted">{body}</p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
          <div className={`${styles.visual} order-1 rounded-sheet border border-line bg-raised p-6 shadow-paper sm:p-8 lg:order-2`}>
            <StoryDrawing />
            <div className="mt-5 space-y-3 border-t border-line pt-5">
              <p className="text-small font-medium text-forest">{say('Different needs. Different kinds of help.', 'अलग ज़रूरतें। अलग तरह की मदद।')}</p>
              <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                <div className="flex items-center gap-2 text-caption text-ink-soft"><UsersRound className="h-4 w-4 text-bronze" aria-hidden />{say('An advocate', 'अधिवक्ता')}</div>
                <div className="flex items-center gap-2 text-caption text-ink-soft"><Landmark className="h-4 w-4 text-bronze" aria-hidden />{say('Free legal aid', 'निःशुल्क कानूनी सहायता')}</div>
                <div className="flex items-center gap-2 text-caption text-ink-soft"><Shield className="h-4 w-4 text-bronze" aria-hidden />{say('The police', 'पुलिस')}</div>
              </div>
            </div>
            <Link href="/ask" className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-control text-small font-medium text-bronze hover:text-bronze-deep hover:underline">{say('Start with your question', 'अपने प्रश्न से शुरू करें')}<ArrowRight className="h-4 w-4" aria-hidden /></Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Three states of one continuous question-to-help diagram, decorative only. */
function StoryDrawing() {
  return (
    <svg aria-hidden="true" viewBox="0 0 480 330" className={`${styles.drawing} w-full text-forest`} fill="none">
      <path d="M20 282H460M20 48H460" stroke="rgb(var(--c-line))" />
      <g className={styles.speak}>
        {Array.from({ length: 25 }, (_, i) => <path key={i} d={`M${76 + i * 7} ${165 - Math.sin(i * .6) ** 2 * 36}V${165 + Math.sin(i * .6) ** 2 * 36}`} stroke={i < 5 || i > 19 ? 'rgb(var(--c-bronze))' : 'currentColor'} strokeWidth="3" strokeLinecap="round" />)}
        <rect x="52" y="100" width="222" height="130" rx="20" fill="rgb(var(--c-sage))" fillOpacity=".2" stroke="currentColor" strokeWidth="1.5" />
        <path d="m76 230-15 18 1-22" stroke="currentColor" strokeWidth="1.5" />
      </g>
      <g className={styles.understand}>
        <rect x="158" y="73" width="164" height="184" rx="16" fill="rgb(var(--c-sage))" stroke="currentColor" strokeWidth="1.5" />
        <path d="M187 115h105M187 140h90M187 165h105M187 190h68" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="314" cy="237" r="28" fill="rgb(var(--c-raised))" stroke="rgb(var(--c-bronze))" strokeWidth="1.5" />
        <path d="m302 238 8 8 17-20" stroke="rgb(var(--c-bronze))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <g className={styles.route}>
        <path className={styles.routeLine} d="M74 165H160C223 165 208 91 289 91H379M160 165H379M160 165C223 165 208 239 289 239H379" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="74" cy="165" r="20" fill="rgb(var(--c-sage))" stroke="currentColor" strokeWidth="1.5" />
        {[91, 165, 239].map((y, i) => <g key={y}><rect x="360" y={y - 20} width="40" height="40" rx="9" fill={i === 1 ? 'rgb(var(--c-bronze))' : 'rgb(var(--c-forest))'} /><path d={`m372 ${y} 7 7 10-14`} stroke="rgb(var(--c-raised))" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></g>)}
        <circle cx="162" cy="165" r="5" fill="rgb(var(--c-bronze))" />
      </g>
      <g className={styles.rest} opacity=".16"><path d="M100 165C190 165 230 91 380 91M100 165H380M100 165C190 165 230 239 380 239" stroke="currentColor" strokeWidth="1.5" /><circle cx="100" cy="165" r="14" fill="currentColor" />{[91,165,239].map(y=><rect key={y} x="367" y={y-13} width="26" height="26" rx="5" fill="rgb(var(--c-bronze))" />)}</g>
    </svg>
  );
}
