'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { ArrowRight, AudioLines, Check, Landmark, MessageSquare, Shield, UsersRound } from 'lucide-react';
import { useLocale } from '@/lib/i18n/locale';
import styles from './HowItWorks.module.css';

/** Three complete scenes share a native sticky frame. ScrollTrigger changes emphasis, never pin spacers. */
export function HowItWorks() {
  const { locale } = useLocale();
  const say = (en: string, hi: string) => locale === 'hi' ? hi : en;
  const rootRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const track = trackRef.current;
    if (!root || !track || typeof IntersectionObserver === 'undefined') return;
    const hints = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    if (!window.matchMedia('(min-width: 1024px) and (prefers-reduced-motion: no-preference)').matches || hints.connection?.saveData || navigator.hardwareConcurrency <= 4 || (hints.deviceMemory !== undefined && hints.deviceMemory <= 4)) return;
    let disposed = false;
    let dispose: (() => void) | undefined;
    const mount = async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
      if (disposed) return;
      gsap.registerPlugin(ScrollTrigger);
      const media = gsap.matchMedia();
      media.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        root.dataset.storyEnhanced = 'true';
        let visible = false;
        const running = () => { root.dataset.storyRunning = String(visible && !document.hidden); };
        const trigger = ScrollTrigger.create({
          trigger: track, start: 'top 112px', end: 'bottom bottom-=32px',
          onUpdate: self => {
            const next = String(Math.min(2, Math.floor(self.progress * 3)));
            if (root.dataset.storyActive !== next) root.dataset.storyActive = next;
            root.style.setProperty('--story-progress', String(self.progress));
          },
          onToggle: self => { visible = self.isActive; running(); },
        });
        document.addEventListener('visibilitychange', running);
        return () => {
          trigger.kill(); document.removeEventListener('visibilitychange', running);
          delete root.dataset.storyEnhanced; delete root.dataset.storyRunning;
          root.dataset.storyActive = '0'; root.style.removeProperty('--story-progress');
        };
      });
      dispose = () => media.revert();
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect(); void mount().catch(() => undefined);
    }, { rootMargin: '320px' });
    observer.observe(root);
    return () => { disposed = true; observer.disconnect(); dispose?.(); };
  }, []);

  const steps = [
    { title: say('Start with your words.', 'अपनी बात से शुरू करें।'), body: say('Speak or type in the language you are comfortable with. You can ask without creating an account.', 'जिस भाषा में आप सहज हैं, उसमें बोलें या लिखें। बिना खाता बनाए भी प्रश्न पूछ सकते हैं।'), label: say('Speak', 'बोलें') },
    { title: say('Make sense of what happened.', 'जो हुआ, उसे समझें।'), body: say('Review your words, check the important facts, and explore your options in plain language.', 'अपनी बात जाँचें, ज़रूरी तथ्य देखें और अपने विकल्प सरल भाषा में समझें।'), label: say('Understood', 'समझें') },
    { title: say('Find the right next step.', 'सही अगला कदम पाएँ।'), body: say('Your circumstances may call for an advocate, free legal aid, or the police. Understand where to turn and what to take with you.', 'आपकी परिस्थितियों में अधिवक्ता, निःशुल्क कानूनी सहायता या पुलिस की ज़रूरत हो सकती है। जानें कि कहाँ जाएँ और क्या साथ ले जाएँ।'), label: say('Routed', 'सही मदद तक') },
  ];

  return <section ref={rootRef} id="how-it-works" data-story-active="0" className={`${styles.story} scroll-mt-28 border-t border-line py-section`} aria-labelledby="how-it-works-title">
    <div className="mx-auto max-w-page px-5 sm:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-6 lg:mb-10">
        <div className="max-w-2xl"><p className="mb-4 text-eyebrow font-semibold uppercase text-bronze">{say('How it works', 'यह कैसे काम करता है')}</p><h2 id="how-it-works-title" className="font-display text-h2 font-semibold">{say('From your words to your next step.', 'आपकी बात से आपके अगले कदम तक।')}</h2></div>
        <Link href="#for-advocates" className="inline-flex min-h-11 items-center gap-2 rounded-control text-caption text-muted underline underline-offset-4 hover:text-forest">{say('Skip the walkthrough', 'प्रक्रिया छोड़कर आगे जाएँ')}<ArrowRight className="h-4 w-4" aria-hidden /></Link>
      </div>
      <div ref={trackRef} className={styles.track}>
        <div className={styles.sticky}>
          <div className={styles.progress} aria-hidden="true"><span /></div>
          <ol className={styles.scenes}>
            {steps.map((step, index) => <li key={index} data-story-step={index} className={styles.scene}>
              <div className={styles.copy}>
                <p className="mb-5 flex items-center gap-3 text-caption font-medium text-bronze"><span className="font-display text-[28px] leading-none">0{index + 1}</span><span className="h-px w-8 bg-bronze/50" aria-hidden />{step.label}</p>
                <h3 className="max-w-[15ch] font-display text-h1 font-semibold">{step.title}</h3>
                <p className="mt-5 max-w-[36ch] text-lead text-muted">{step.body}</p>
                <p className="mt-7 text-caption text-muted">{say('Your question. Your pace. Your choice.', 'आपका प्रश्न। आपकी गति। आपका निर्णय।')}</p>
              </div>
              <div className={styles.visual}>
                {index === 0 && <div className={styles.speech}>
                  <span className={styles.voiceIcon}><AudioLines className="h-7 w-7" aria-hidden /></span>
                  <p className="mt-5 font-display text-h3 font-semibold text-forest">{say('Tell us what happened.', 'बताएँ कि क्या हुआ।')}</p>
                  <svg aria-hidden="true" viewBox="0 0 320 100" className={styles.wave} fill="none">{Array.from({ length: 35 }, (_, i) => {
                    const height = 8 + Math.sin(i * .47) ** 2 * 63;
                    return <path key={i} className={styles.waveBar} style={{ animationDelay: `${i * -47}ms` }} d={`M${7 + i * 9} ${(50 - height / 2).toFixed(3)}v${height.toFixed(3)}`} stroke={i < 7 || i > 27 ? 'rgb(var(--c-bronze))' : 'rgb(var(--c-forest))'} strokeWidth="3" strokeLinecap="round" />;
                  })}</svg>
                  <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-sage px-4 py-2 text-caption text-forest"><MessageSquare className="h-4 w-4" aria-hidden />{say('Voice or text, in your language', 'आपकी भाषा में, आवाज़ या लिखित')}</div>
                  <p className="mt-6 text-caption text-muted">{say('An illustration of the process. No microphone is recording here.', 'प्रक्रिया का चित्रण। यहाँ माइक्रोफ़ोन रिकॉर्ड नहीं कर रहा है।')}</p>
                </div>}
                {index === 1 && <div className={styles.transcript}>
                  <p className="mb-5 flex items-center gap-2 text-caption font-medium text-bronze"><MessageSquare className="h-4 w-4" aria-hidden />{say('Illustrative transcript', 'नमूना प्रतिलेख')}</p>
                  <p className="font-display text-[clamp(24px,2.2vw,32px)] font-medium leading-[1.45] text-forest">{locale === 'hi' ? <>“मैंने <mark>पिछले महीने</mark> किराए का घर छोड़ा। मेरा <mark>डिपॉज़िट वापस नहीं मिला</mark>।”</> : <>“I moved out <mark>last month</mark>. My <mark>rental deposit hasn’t been returned</mark>.”</>}</p>
                  <div className="mt-7 border-t border-line pt-5"><p className="mb-3 text-caption font-medium text-muted">{say('Key facts to review', 'जाँचने योग्य मुख्य तथ्य')}</p><div className="flex flex-wrap gap-2"><span className={styles.fact}><Check className="h-3.5 w-3.5" aria-hidden />{say('When it happened', 'कब हुआ')}</span><span className={styles.fact}><Check className="h-3.5 w-3.5" aria-hidden />{say('What is unresolved', 'क्या बाकी है')}</span></div></div>
                  <p className="mt-6 text-caption text-muted">{say('A fictional example, not a live conversation or legal assessment.', 'काल्पनिक उदाहरण; असली बातचीत या कानूनी आकलन नहीं।')}</p>
                </div>}
                {index === 2 && <div className={styles.routing}>
                  <p className="mb-4 text-caption font-medium text-bronze">{say('Different needs. Different kinds of help.', 'अलग ज़रूरतें। अलग तरह की मदद।')}</p>
                  <div className={styles.routeDiagram}>
                    <div className={styles.routeOrigin}><MessageSquare className="h-6 w-6" aria-hidden /><span>{say('Your question', 'आपका प्रश्न')}</span></div>
                    <svg aria-hidden="true" className={styles.routePaths} viewBox="0 0 420 280" preserveAspectRatio="none" fill="none"><path d="M63 140H115C165 140 142 45 215 45H285M63 140H285M63 140H115C165 140 142 235 215 235H285" stroke="rgb(var(--c-line-strong))" strokeWidth="1.5" /><path className={styles.litPath} d="M63 140H285" stroke="rgb(var(--c-bronze))" strokeWidth="2.5" /></svg>
                    <div className={styles.destinations}>
                      <div className={styles.destination}><span><UsersRound className="h-5 w-5" aria-hidden /></span><div><p>{say('An advocate', 'अधिवक्ता')}</p><p className={styles.destinationNote}>{say('Relevant to your need', 'आपकी ज़रूरत से संबंधित')}</p></div></div>
                      <div className={`${styles.destination} ${styles.selectedDestination}`}><span><Landmark className="h-5 w-5" aria-hidden /></span><div><p>{say('Free legal aid', 'निःशुल्क कानूनी सहायता')}</p><p className={styles.destinationNote}>NALSA <strong>15100</strong></p></div></div>
                      <div className={styles.destination}><span><Shield className="h-5 w-5" aria-hidden /></span><div><p>{say('The police', 'पुलिस')}</p><p className={styles.destinationNote}>{say('Emergency: ', 'आपातकाल: ')}<strong>112</strong></p></div></div>
                    </div>
                  </div>
                  <p className="mt-4 text-caption text-muted">{say('Illustrative pathways, not a recommendation for the example above. The next step depends on your circumstances.', 'नमूना रास्ते; ऊपर के उदाहरण के लिए सुझाव नहीं। अगला कदम आपकी परिस्थितियों पर निर्भर करता है।')}</p>
                </div>}
              </div>
            </li>)}
          </ol>
        </div>
      </div>
      <Link href="/ask" className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-control text-small font-medium text-bronze hover:text-bronze-deep hover:underline">{say('Start with your question', 'अपने प्रश्न से शुरू करें')}<ArrowRight className="h-4 w-4" aria-hidden /></Link>
    </div>
  </section>;
}
