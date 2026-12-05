'use client';

import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Phone } from 'lucide-react';
import { SiteFooter } from '@/components/SiteFooter';
import { BottomTagline } from '@/components/BottomTagline';
import { Notice } from '@/components/primitives/Notice';
import { Reveal } from '@/components/primitives/Reveal';
import { buttonClass, quietLinkCls } from '@/components/primitives/styles';
import { PRACTICE_AREAS } from '@/lib/constants/practice-areas';
import { useT } from '@/lib/i18n/locale';
import { N } from '@/lib/i18n/translate';

const wrap = 'mx-auto w-full max-w-wide px-5 sm:px-8 xl:px-10';
const band = 'scroll-mt-20 py-section';
const pad2 = (n: number) => String(n).padStart(2, '0');

const STEPS = [
  {
    title: N('Describe your situation'),
    body: N('Speak or type in the language you are most comfortable with. Nothing needs to be in legal vocabulary.'),
  },
  {
    title: N('Understand your options'),
    body: N('Get a plain-language overview of the kind of matter it is, which documents to keep ready and what usually comes next.'),
  },
  {
    title: N('Talk to an advocate'),
    body: N('Browse advocates by practice area, language and consultation mode, then request a consultation.'),
  },
];

const FEATURES = [
  { title: N('Speak in your language'), body: N('Voice and text intake in Hindi, English and ten more Indian languages.') },
  { title: N('Plain-language guidance'), body: N('General information about your rights, written to be understood, not to impress.') },
  { title: N('A neutral directory'), body: N('Advocates are listed newest first. Position is never sold and profiles cannot advertise.') },
  { title: N('Fees shown up front'), body: N('Each profile shows an indicative consultation fee before you request anything.') },
  { title: N('Video, phone or in person'), body: N('Choose the way you want to speak with an advocate and filter the directory by it.') },
  { title: N('Private by default'), body: N('Voice is turned into text for your review and is not recorded. You decide what is sent.') },
];

/** Section heading: docket eyebrow, then a large display line. */
function Heading({ index, eyebrow, children, className = '', size = 'text-display' }: { index: string; eyebrow: string; children: React.ReactNode; className?: string; size?: string }) {
  return (
    <div className={className}>
      <p className="nl-eyebrow">
        <span className="font-medium">§ {index}</span>
        <span className="opacity-70">{eyebrow}</span>
      </p>
      <h2 className={`mt-6 font-display ${size} font-medium text-ink`}>{children}</h2>
    </div>
  );
}

/** A made-up question and the shape of the plain-language summary it gets, set like a case file. Labelled as an illustration. */
function WorkedExample() {
  const t = useT();
  const rows = [
    { k: 'Kind of matter', v: 'Renting & tenancy', strong: true },
    { k: 'Keep ready', v: 'The rent agreement, the deposit receipt and your messages with the landlord.' },
    { k: 'What usually comes next', v: 'A written notice asking for the deposit back, and a talk with an advocate if there is no reply.' },
  ];
  return (
    <figure className="relative">
      {/* A second sheet behind the file, slightly turned. */}
      <span aria-hidden className="absolute inset-0 translate-x-3 translate-y-3 rotate-[1.2deg] rounded-sheet border border-line bg-sunk" />
      <div className="relative overflow-hidden rounded-sheet border border-line bg-raised shadow-lift">
        <figcaption className="flex items-center justify-between bg-ink px-6 py-3 font-mono text-caption uppercase tracking-[0.14em] text-cream sm:px-8">
          <span>{t('Example')}</span>
          <span className="text-gold-soft">{t('Illustration only')}</span>
        </figcaption>

        <div className="px-6 pb-2 pt-7 sm:px-8">
          <p className="font-mono text-caption uppercase tracking-[0.14em] text-muted">{t('You write')}</p>
          <blockquote className="mt-3 font-display text-h2 italic leading-snug text-ink">
            <span aria-hidden className="mr-1 text-bronze">&ldquo;</span>
            {t('My landlord has not returned my security deposit, three months after I moved out.')}
          </blockquote>
        </div>

        <div className="mx-6 my-7 flex items-center gap-3 sm:mx-8" aria-hidden>
          <span className="h-px flex-1 bg-line-strong" />
          <span className="h-2 w-2 rotate-45 border border-bronze" />
          <span className="h-px flex-1 bg-line-strong" />
        </div>

        <div className="px-6 pb-8 sm:px-8">
          <p className="font-mono text-caption uppercase tracking-[0.14em] text-muted">{t('NyayLink explains')}</p>
          <dl className="mt-3 divide-y divide-line-soft">
            {rows.map((r) => (
              <div key={r.k} className="grid gap-1 py-3.5 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-6">
                <dt className="text-small text-muted">{t(r.k)}</dt>
                <dd className={`text-small ${r.strong ? 'font-medium text-bronze-deep' : 'text-ink-soft'}`}>{t(r.v)}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-5 text-caption text-muted">{t('An example of the format, not advice on any real case.')}</p>
        </div>
      </div>
    </figure>
  );
}

export function HomeSections() {
  const t = useT();
  return (
    <>
      <BottomTagline />

      {/* § 01 About: the problem, the three steps, and what an answer looks like */}
      <section id="about" className={band}>
        <div className={wrap}>
          <Reveal>
            <Heading index="01" eyebrow={t('About')} className="max-w-4xl">
              {t('Most people do not know where to start. We help with the first step.')}
            </Heading>
          </Reveal>

          <div className="mt-16 grid gap-x-20 gap-y-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
            <Reveal>
              <p className="max-w-xl text-lead text-ink-soft">
                {t('A legal problem usually begins with questions: Is this serious? Do I need a lawyer? Who can I trust? NyayLink gives you a calm place to ask, and a straight path to a real advocate when you need one.')}
              </p>

              <ol className="mt-12 border-t border-line-strong">
                {STEPS.map((s, i) => (
                  <li key={s.title} className="group grid grid-cols-[4.5rem_minmax(0,1fr)] gap-4 border-b border-line py-7 sm:grid-cols-[6rem_minmax(0,1fr)]">
                    <span aria-hidden className="nl-numeral text-[3.5rem] leading-none transition-colors duration-slow group-hover:text-bronze/15 sm:text-[4.5rem]">
                      {pad2(i + 1)}
                    </span>
                    <div className="pt-1">
                      <h3 className="font-display text-h3 font-medium text-ink">{t(s.title)}</h3>
                      <p className="mt-2 max-w-md text-small text-muted">{t(s.body)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </Reveal>

            <Reveal delay={0.1} className="lg:sticky lg:top-28 lg:self-start">
              <WorkedExample />
            </Reveal>
          </div>
        </div>
      </section>

      {/* Article 39A: the constitutional promise this product serves, and where to get free help today */}
      <section data-surface="dark" aria-labelledby="promise-title" className="nl-colonnade relative overflow-hidden py-section text-cream">
        <div className={`${wrap} relative`}>
          <Reveal>
            <p className="nl-eyebrow on-night">{t('The Constitution of India · Article 39A')}</p>
            <h2 id="promise-title" className="sr-only">{t('Equal justice and free legal aid')}</h2>
            <blockquote className="mt-10 max-w-5xl font-display text-h1 font-medium leading-[1.15] sm:text-display sm:leading-[1.05]">
              <span className="gold-text">
                {t('“…to ensure that opportunities for securing justice are not denied to any citizen by reason of economic or other disabilities.”')}
              </span>
            </blockquote>
          </Reveal>

          <Reveal delay={0.1} className="mt-16 grid gap-px overflow-hidden rounded-panel border border-gold/20 bg-gold/20 sm:grid-cols-2">
            <a href="tel:15100" className="group flex items-center justify-between gap-6 bg-night p-6 transition-colors duration-base hover:bg-night-deep sm:p-8">
              <span>
                <span className="block text-caption uppercase tracking-[0.16em] text-stone">{t('Free legal aid')}</span>
                <span className="mt-2 block font-display text-h2 text-cream">NALSA 15100</span>
              </span>
              <Phone aria-hidden className="h-6 w-6 shrink-0 text-gold transition-transform duration-base group-hover:-rotate-12" strokeWidth={1.5} />
            </a>
            <a href="tel:112" className="group flex items-center justify-between gap-6 bg-night p-6 transition-colors duration-base hover:bg-night-deep sm:p-8">
              <span>
                <span className="block text-caption uppercase tracking-[0.16em] text-stone">{t('Emergency')}</span>
                <span className="mt-2 block font-display text-h2 text-cream">112</span>
              </span>
              <Phone aria-hidden className="h-6 w-6 shrink-0 text-gold transition-transform duration-base group-hover:-rotate-12" strokeWidth={1.5} />
            </a>
          </Reveal>
        </div>
      </section>

      {/* § 02 Features: a colonnade of what the product does, with the preview disclosure */}
      <section id="features" className={`${band} bg-sunk`}>
        <div className={wrap}>
          <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:items-end">
            <Reveal>
              <Heading index="02" eyebrow={t('Features')}>{t('Built for people, not for paperwork.')}</Heading>
            </Reveal>
            <Reveal delay={0.06}>
              <p className="text-lead text-muted">
                {t('Every part of NyayLink is designed around one idea: you should understand what is happening and what it will cost before you commit to anything.')}
              </p>
            </Reveal>
          </div>

          <ul className="mt-16 grid gap-px border-y border-line-strong bg-line sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f, i) => (
              <li key={f.title} className="group relative bg-sunk">
                <span aria-hidden className="absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 bg-bronze transition-transform duration-slow ease-standard group-hover:scale-x-100" />
                <Reveal delay={(i % 3) * 0.06} className="h-full p-7 sm:p-9">
                  <span aria-hidden className="font-mono text-caption text-bronze-deep">{pad2(i + 1)}</span>
                  <h3 className="mt-10 font-display text-h3 font-medium text-ink">{t(f.title)}</h3>
                  <p className="mt-3 max-w-sm text-small text-muted">{t(f.body)}</p>
                </Reveal>
              </li>
            ))}
          </ul>

          <Reveal className="mt-14">
            <Notice tone="info" title={t('NyayLink is currently a preview')} className="p-5 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="max-w-2xl text-small text-muted">
                  {t('Booking is a demonstration for now and no request is sent to an advocate. We will say so plainly until that changes.')}
                </p>
                <Link href="/discover" className={buttonClass({ variant: 'secondary', size: 'md', className: 'shrink-0' })}>
                  {t('Browse the directory')}
                </Link>
              </div>
            </Notice>
          </Reveal>
        </div>
      </section>

      {/* § 03 Practice areas: an index, not a grid of cards */}
      <section id="areas" className={band}>
        <div className={`${wrap} grid gap-x-20 gap-y-12 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]`}>
          <Reveal className="lg:sticky lg:top-28 lg:self-start">
            <Heading index="03" eyebrow={t('Practice areas')} size="text-h1">
              {t('Find help for the problem you actually have.')}
            </Heading>
            <p className="mt-6 text-lead text-muted">
              {t('Pick the area closest to your situation. You can narrow by language and consultation mode once you are in the directory.')}
            </p>
          </Reveal>

          <Reveal delay={0.08}>
            <ul className="border-t border-line-strong">
              {PRACTICE_AREAS.map((p, i) => (
                <li key={p.id} className="border-b border-line">
                  <Link
                    href={`/discover?category=${p.id}`}
                    className="group relative flex min-h-[72px] items-center gap-5 overflow-hidden px-3 py-4 sm:px-5"
                  >
                    {/* Ink rises from the bottom on hover. */}
                    <span aria-hidden className="absolute inset-0 origin-bottom scale-y-0 bg-ink transition-transform duration-slow ease-standard group-hover:scale-y-100 group-focus-visible:scale-y-100" />
                    <span aria-hidden className="relative w-8 font-mono text-caption text-bronze-deep transition-colors duration-slow group-hover:text-gold">{pad2(i + 1)}</span>
                    <span className="relative flex-1 font-display text-h3 text-ink transition-[color,transform] duration-slow ease-standard group-hover:translate-x-2 group-hover:text-cream sm:text-[1.625rem]">
                      {t(p.label)}
                    </span>
                    <ArrowUpRight aria-hidden className="relative h-5 w-5 text-bronze-deep transition-[color,transform] duration-slow ease-standard group-hover:rotate-45 group-hover:text-gold" strokeWidth={1.6} />
                  </Link>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* Two ways in: ask a question, or list a practice */}
      <section id="contact" className="scroll-mt-20 pb-section">
        <div className={`${wrap} grid gap-5 lg:grid-cols-2`}>
          <Reveal className="h-full">
            <div data-surface="dark" className="nl-colonnade flex h-full flex-col justify-between gap-12 rounded-sheet p-8 text-cream sm:p-12">
              <div>
                <p className="nl-eyebrow on-night">{t('Ask a question')}</p>
                <h2 className="mt-6 font-display text-h1 font-medium"><span className="gold-text">{t('Have a question right now?')}</span></h2>
                <p className="mt-4 max-w-md text-body text-cream/80">{t('Describe your situation in your own words. No account is needed to ask.')}</p>
              </div>
              <Link
                href="/ask"
                className="group inline-flex h-14 w-fit items-center gap-3 rounded-full border border-gold pl-7 pr-2 font-medium text-gold-soft transition-colors duration-base hover:bg-gold hover:text-night"
              >
                {t('Ask NyayLink')}
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold text-night transition-transform duration-base group-hover:translate-x-1 group-hover:bg-night group-hover:text-gold">
                  <ArrowRight aria-hidden className="h-4 w-4" />
                </span>
              </Link>
            </div>
          </Reveal>
          <Reveal delay={0.08} className="h-full">
            <div className="flex h-full flex-col justify-between gap-12 rounded-sheet border border-line-strong bg-raised p-8 sm:p-12">
              <div>
                <p className="nl-eyebrow">{t('For advocates')}</p>
                <h2 className="mt-6 font-display text-h1 font-medium text-ink">{t('Are you an advocate?')}</h2>
                <p className="mt-4 max-w-md text-body text-muted">
                  {t('Create a profile with your Bar Council enrolment details and be found by people who need your practice area and language. No paid placement, no advertising.')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <Link href="/signup?role=advocate" className={buttonClass({ variant: 'secondary', size: 'lg' })}>
                  {t('Create an advocate profile')}
                </Link>
                <Link href="/login?role=advocate" className={`${quietLinkCls} py-2 text-small`}>
                  {t('Advocate sign in')}
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <SiteFooter />
    </>
  );
}
