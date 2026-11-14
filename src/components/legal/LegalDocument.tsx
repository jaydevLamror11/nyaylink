'use client';

import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { SiteFooter } from '@/components/SiteFooter';
import { Reveal } from '@/components/primitives/Reveal';
import { linkCls, quietLinkCls } from '@/components/primitives/styles';
import { LEGAL } from '@/lib/legal';
import { useT } from '@/lib/i18n/locale';
import type { LegalBlock, LegalSection } from './types';

interface LegalDocumentProps {
  title: string;
  intro: string;
  sections: LegalSection[];
  other: { href: string; label: string };
}

export function LegalDocument({ title, intro, sections, other }: LegalDocumentProps) {
  const t = useT();
  return (
    <div className="min-h-[100dvh] bg-paper text-ink">
      <Navbar />
      <main id="main-content" className="mx-auto max-w-page px-5 py-12 sm:px-8 sm:py-16">
        <header className="max-w-prose">
          <h1 className="font-display text-forest text-h1 font-medium">{t(title)}</h1>
          <p className="mt-3 text-caption text-muted">{t('Last updated: {date}', { date: t(LEGAL.updated) })}</p>
          <p className="mt-6 text-lead text-ink-soft">{t(intro)}</p>
        </header>

        <div className="mt-12 grid gap-x-16 gap-y-10 border-t border-line pt-10 lg:grid-cols-[15rem_minmax(0,1fr)]">
          <nav aria-label={t('On this page')} className="lg:sticky lg:top-24 lg:self-start">
            <h2 className="font-display text-h3 font-medium">{t('On this page')}</h2>
            <ol className="mt-3 border-l border-line">
              {sections.map((s, i) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className="-ml-px flex gap-2 border-l-2 border-transparent py-1.5 pl-4 text-small text-muted transition-colors duration-base hover:border-bronze hover:text-ink"
                  >
                    <span className="w-5 shrink-0 font-mono text-caption text-bronze-deep">{i + 1}.</span>
                    <span>{t(s.title)}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="max-w-prose">
            <div className="space-y-12">
              {sections.map((s, i) => (
                <Reveal key={s.id}>
                  <section id={s.id} className="scroll-mt-28">
                    <h2 className="font-display text-h2 font-medium">
                      <span className="mr-2 text-bronze-deep">{i + 1}.</span>
                      {t(s.title)}
                    </h2>
                    <div className="mt-4 space-y-4">
                      {s.blocks.map((b, j) => (
                        <Block key={j} block={b} />
                      ))}
                    </div>
                  </section>
                </Reveal>
              ))}
            </div>

            <div className="mt-16 flex flex-col gap-3 border-t border-line pt-6 text-small sm:flex-row sm:items-center sm:justify-between">
              <Link href={other.href} className={linkCls}>
                {t(other.label)} &rarr;
              </Link>
              <Link href="/" className={quietLinkCls}>
                {t('Back to home')}
              </Link>
            </div>
            <p className="mt-6 text-caption text-muted">{t('General information, not legal advice.')}</p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

function Block({ block }: { block: LegalBlock }) {
  const t = useT();
  if ('p' in block) {
    return <p className="text-body text-ink-soft">{t(block.p)}</p>;
  }
  if ('ul' in block) {
    return (
      <ul className="space-y-2.5 text-body text-ink-soft">
        {block.ul.map((item) => (
          <li key={item} className="flex gap-3">
            <span aria-hidden className="mt-[0.7em] h-1.5 w-1.5 shrink-0 rounded-full bg-bronze" />
            <span>{t(item)}</span>
          </li>
        ))}
      </ul>
    );
  }
  return <GrievanceCard />;
}

function GrievanceCard() {
  const t = useT();
  const g = LEGAL.grievance;
  const missing = <span className="text-warning">{t('To be added')}</span>;
  return (
    <div className="rounded-panel border border-bronze/40 bg-bronze/[0.07] p-5">
      <h3 className="font-display text-h3 font-medium">{t('Grievance officer')}</h3>
      <dl className="mt-3 space-y-2 text-small">
        <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
          <dt className="w-24 shrink-0 text-muted">{t('Name')}</dt>
          <dd>{g.officer ?? missing}</dd>
        </div>
        <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
          <dt className="w-24 shrink-0 text-muted">{t('Email')}</dt>
          <dd>
            {g.email ? (
              <a href={`mailto:${g.email}`} className="text-bronze-deep underline underline-offset-4">
                {g.email}
              </a>
            ) : (
              missing
            )}
          </dd>
        </div>
        <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
          <dt className="w-24 shrink-0 text-muted">{t('Address')}</dt>
          <dd>{g.address ?? missing}</dd>
        </div>
      </dl>
    </div>
  );
}
