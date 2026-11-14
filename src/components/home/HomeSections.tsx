'use client';

import Link from 'next/link';
import { SiteFooter } from '@/components/SiteFooter';
import { BottomTagline } from '@/components/BottomTagline';
import { Notice } from '@/components/primitives/Notice';
import { Reveal } from '@/components/primitives/Reveal';
import { buttonClass, quietLinkCls } from '@/components/primitives/styles';
import { PRACTICE_AREAS } from '@/lib/constants/practice-areas';
import { useT } from '@/lib/i18n/locale';
import { N } from '@/lib/i18n/translate';

const wrap = 'mx-auto w-full max-w-page px-5 sm:px-8';
const band = 'scroll-mt-20 border-t border-line py-section';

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

/** A made-up question and the shape of the plain-language summary it gets. Labelled as an illustration on the page. */
function WorkedExample() {
  const t = useT();
  return (
    <figure className="rounded-sheet border border-line bg-raised shadow-paper">
      <figcaption className="flex items-center justify-between border-b border-line-soft px-6 py-3 text-caption text-muted">
        <span className="font-medium text-forest">{t('Example')}</span>
        <span>{t('Illustration only')}</span>
      </figcaption>

      <div className="px-6 pb-2 pt-6 sm:px-8">
        <p className="text-caption text-brass uppercase tracking-wider font-medium">{t('You write')}</p>
        <blockquote className="mt-2 border-l-2 border-forest pl-4 font-display text-h3 italic text-ink">
          {t('My landlord has not returned my security deposit, three months after I moved out.')}
        </blockquote>
      </div>

      <div className="mx-6 my-6 border-t border-dashed border-line-strong sm:mx-8" aria-hidden />

      <div className="px-6 pb-8 sm:px-8">
        <p className="text-caption text-brass uppercase tracking-wider font-medium">{t('NyayLink explains')}</p>
        <dl className="mt-3 divide-y divide-line-soft">
          <div className="grid gap-1 py-3 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-5">
            <dt className="text-small text-muted">{t('Kind of matter')}</dt>
            <dd className="text-small font-medium text-forest">{t('Renting & tenancy')}</dd>
          </div>
          <div className="grid gap-1 py-3 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-5">
            <dt className="text-small text-muted">{t('Keep ready')}</dt>
            <dd className="text-small text-ink-soft">{t('The rent agreement, the deposit receipt and your messages with the landlord.')}</dd>
          </div>
          <div className="grid gap-1 py-3 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-5">
            <dt className="text-small text-muted">{t('What usually comes next')}</dt>
            <dd className="text-small text-ink-soft">{t('A written notice asking for the deposit back, and a talk with an advocate if there is no reply.')}</dd>
          </div>
        </dl>
        <p className="mt-4 text-caption text-muted">{t('An example of the format, not advice on any real case.')}</p>
      </div>
    </figure>
  );
}

export function HomeSections() {
  const t = useT();
  return (
    <>
      <BottomTagline />

      {/* About: the problem, the three steps, and what an answer looks like */}
      <section id="about" className={band}>
        <div className={`${wrap} grid gap-x-16 gap-y-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]`}>
          <Reveal>
            <h2 className="font-display text-h1 font-medium text-forest">
              {t('Most people do not know where to start. We help with the first step.')}
            </h2>
            <p className="mt-5 text-lead text-muted">
              {t('A legal problem usually begins with questions: Is this serious? Do I need a lawyer? Who can I trust? NyayLink gives you a calm place to ask, and a straight path to a real advocate when you need one.')}
            </p>

            <ol className="mt-10 space-y-7 border-l border-forest/30 pl-7">
              {STEPS.map((s) => (
                <li key={s.title} className="relative">
                  <span aria-hidden className="absolute -left-[33px] top-[0.6em] h-2.5 w-2.5 rounded-full border-2 border-forest bg-paper" />
                  <h3 className="font-display text-h3 font-medium text-forest">{t(s.title)}</h3>
                  <p className="mt-1.5 text-small text-muted">{t(s.body)}</p>
                </li>
              ))}
            </ol>
          </Reveal>

          <Reveal delay={0.1} className="lg:pt-3">
            <WorkedExample />
          </Reveal>
        </div>
      </section>

      {/* Features: a ledger of what the product does, with the preview disclosure */}
      <section id="features" className={`${band} bg-sunk/50`}>
        <div className={wrap}>
          <Reveal className="max-w-2xl">
            <h2 className="font-display text-h1 font-medium text-forest">{t('Built for people, not for paperwork.')}</h2>
            <p className="mt-5 text-lead text-muted">
              {t('Every part of NyayLink is designed around one idea: you should understand what is happening and what it will cost before you commit to anything.')}
            </p>
          </Reveal>

          <ul className="mt-12 grid gap-x-16 md:grid-cols-2">
            {FEATURES.map((f, i) => (
              <li key={f.title} className="border-t border-line-strong py-6">
                <Reveal delay={(i % 2) * 0.06}>
                  <h3 className="font-display text-h3 font-medium text-forest">{t(f.title)}</h3>
                  <p className="mt-2 max-w-md text-small text-muted">{t(f.body)}</p>
                </Reveal>
              </li>
            ))}
          </ul>

          <Reveal className="mt-14">
            <Notice tone="info" title={t('NyayLink is currently a preview')} className="p-5 sm:p-6 bg-raised border-line">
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

      {/* Practice areas: an index, not a grid of cards */}
      <section id="areas" className={band}>
        <div className={`${wrap} grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]`}>
          <Reveal className="lg:sticky lg:top-28 lg:self-start">
            <h2 className="font-display text-h1 font-medium text-forest">{t('Find help for the problem you actually have.')}</h2>
            <p className="mt-5 text-lead text-muted">
              {t('Pick the area closest to your situation. You can narrow by language and consultation mode once you are in the directory.')}
            </p>
          </Reveal>

          <Reveal delay={0.08}>
            <ul className="border-t border-line-strong">
              {PRACTICE_AREAS.map((p) => (
                <li key={p.id} className="border-b border-line">
                  <Link
                    href={`/discover?category=${p.id}`}
                    className="group flex min-h-[60px] items-center justify-between gap-4 px-1 py-3 transition-colors duration-base hover:bg-sunk"
                  >
                    <span className="font-display text-h3 text-ink transition-colors duration-base group-hover:text-forest">{t(p.label)}</span>
                    <span aria-hidden className="text-forest transition-transform duration-base group-hover:translate-x-1">&rarr;</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* Two ways in: ask a question, or list a practice */}
      <section id="contact" className={`${band} bg-sunk/50`}>
        <div className={`${wrap} grid gap-14 lg:grid-cols-2 lg:gap-0`}>
          <Reveal className="lg:pr-16">
            <h2 className="font-display text-h2 font-medium text-forest">{t('Have a question right now?')}</h2>
            <p className="mt-4 max-w-md text-body text-muted">{t('Describe your situation in your own words. No account is needed to ask.')}</p>
            <Link href="/ask" className={buttonClass({ variant: 'primary', size: 'lg', className: 'mt-8 !bg-forest text-white' })}>
              {t('Ask NyayLink')}
            </Link>
          </Reveal>
          <Reveal delay={0.08} className="lg:border-l lg:border-line-strong lg:pl-16">
            <h2 className="font-display text-h2 font-medium text-forest">{t('Are you an advocate?')}</h2>
            <p className="mt-4 max-w-md text-body text-muted">
              {t('Create a profile with your Bar Council enrolment details and be found by people who need your practice area and language. No paid placement, no advertising.')}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link href="/signup?role=advocate" className={buttonClass({ variant: 'secondary', size: 'lg' })}>
                {t('Create an advocate profile')}
              </Link>
              <Link href="/login?role=advocate" className={`${quietLinkCls} py-2 text-small hover:text-forest`}>
                {t('Advocate sign in')}
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <SiteFooter />
    </>
  );
}
