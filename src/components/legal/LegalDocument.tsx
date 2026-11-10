'use client';

import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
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
    <div className="min-h-[100dvh] bg-[#FAF6EE] text-[#1F1A12]">
      <Navbar />
      <main id="main-content" className="mx-auto max-w-3xl px-5 py-12 sm:px-8 sm:py-16">
        <p className="text-[12px] uppercase tracking-[0.2em] text-[#8F6A2A]">{t('Legal')}</p>
        <h1 className="mt-3 font-playfair text-[34px] font-medium leading-tight sm:text-[44px]">{t(title)}</h1>
        <p className="mt-3 text-[13.5px] text-[#6A6154]">
          {t('Last updated: {date}', { date: t(LEGAL.updated) })}
        </p>
        <p className="mt-6 text-[16px] leading-[1.75] text-[#3B3429]">{t(intro)}</p>

        <nav aria-label={t('On this page')} className="mt-8 rounded-xl border border-[rgba(31,26,18,0.12)] bg-[#FFFFFF] p-5">
          <h2 className="text-[12px] uppercase tracking-[0.2em] text-[#8F6A2A]">{t('On this page')}</h2>
          <ol className="mt-3 grid gap-x-8 gap-y-1.5 text-[14.5px] sm:grid-cols-2">
            {sections.map((s, i) => (
              <li key={s.id} className="flex gap-2">
                <span className="w-5 shrink-0 text-[#8F6A2A]">{i + 1}.</span>
                <a href={`#${s.id}`} className="text-[#3B3429] underline-offset-4 hover:text-[#7A5820] hover:underline">
                  {t(s.title)}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="mt-10 space-y-10">
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} className="scroll-mt-28">
              <h2 className="font-playfair text-[24px] font-medium leading-snug sm:text-[27px]">
                <span className="mr-2 text-[#8F6A2A]">{i + 1}.</span>
                {t(s.title)}
              </h2>
              <div className="mt-3 space-y-4">
                {s.blocks.map((b, j) => (
                  <Block key={j} block={b} />
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-[rgba(31,26,18,0.12)] pt-6 text-[14px] sm:flex-row sm:items-center sm:justify-between">
          <Link href={other.href} className="text-[#7A5820] underline-offset-4 hover:underline">
            {t(other.label)} &rarr;
          </Link>
          <Link href="/" className="text-[#6A6154] underline-offset-4 hover:underline">
            {t('Back to home')}
          </Link>
        </div>
        <p className="mt-6 text-[12px] text-[#6A6154]">{t('General information, not legal advice.')}</p>
      </main>
    </div>
  );
}

function Block({ block }: { block: LegalBlock }) {
  const t = useT();
  if ('p' in block) {
    return <p className="text-[15.5px] leading-[1.75] text-[#3B3429]">{t(block.p)}</p>;
  }
  if ('ul' in block) {
    return (
      <ul className="space-y-2.5 text-[15.5px] leading-[1.7] text-[#3B3429]">
        {block.ul.map((item) => (
          <li key={item} className="flex gap-3">
            <span aria-hidden className="mt-[0.7em] h-1.5 w-1.5 shrink-0 rounded-full bg-[#8F6A2A]" />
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
  const missing = <span className="text-[#9A5B10]">{t('To be added')}</span>;
  return (
    <div className="rounded-xl border border-[rgba(143,106,42,0.35)] bg-[rgba(143,106,42,0.06)] p-5">
      <h3 className="text-[12px] uppercase tracking-[0.2em] text-[#7A5820]">{t('Grievance officer')}</h3>
      <dl className="mt-3 space-y-2 text-[15px]">
        <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
          <dt className="w-24 shrink-0 text-[#6A6154]">{t('Name')}</dt>
          <dd>{g.officer ?? missing}</dd>
        </div>
        <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
          <dt className="w-24 shrink-0 text-[#6A6154]">{t('Email')}</dt>
          <dd>
            {g.email ? (
              <a href={`mailto:${g.email}`} className="text-[#7A5820] underline underline-offset-4">
                {g.email}
              </a>
            ) : (
              missing
            )}
          </dd>
        </div>
        <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
          <dt className="w-24 shrink-0 text-[#6A6154]">{t('Address')}</dt>
          <dd>{g.address ?? missing}</dd>
        </div>
      </dl>
    </div>
  );
}
