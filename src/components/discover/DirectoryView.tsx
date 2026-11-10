'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { api, type Lawyer } from '@/lib/api';
import { barCouncilName } from '@/lib/constants/bar-councils';
import {
  CONSULTATION_MODES,
  PRACTICE_AREAS,
  practiceAreaLabel,
  resolvePracticeArea,
} from '@/lib/constants/practice-areas';
import { resolveLanguage } from '@/lib/languages';
import { LANGUAGE_OPTIONS, languageLabel } from '@/lib/language-options';
import { Toaster, toast } from '@/components/auth/toast';

const selectCls =
  'h-11 w-full appearance-none rounded-lg border border-[rgba(243,237,226,0.12)] bg-[#0E1420] px-3 text-[14px] text-[#F3EDE2] outline-none focus:border-[#C9A46A] [&>option]:bg-[#0E1420]';

export function DirectoryView() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const area = resolvePracticeArea(params.get('category')) ?? '';
  const langParam = params.get('lang');
  const language = langParam ? resolveLanguage(langParam).code : '';
  const mode = params.get('mode') ?? '';
  const [query, setQuery] = useState(params.get('q') ?? '');

  const [lawyers, setLawyers] = useState<Lawyer[] | null>(null);
  const [error, setError] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const setParam = useCallback(
    (key: string, value: string) => {
      const q = new URLSearchParams(params.toString());
      if (value) q.set(key, value);
      else q.delete(key);
      router.replace(`${pathname}?${q.toString()}`, { scroll: false });
    },
    [params, pathname, router],
  );

  const load = useCallback(() => {
    setError(false);
    setLawyers(null);
    api
      .listLawyers({ practiceArea: area || null, language: language || null, mode: mode || null, query })
      .then(setLawyers)
      .catch(() => setError(true));
  }, [area, language, mode, query]);

  useEffect(() => {
    const id = window.setTimeout(load, query ? 250 : 0);
    return () => window.clearTimeout(id);
  }, [load, query]);

  const hasFilters = !!(area || language || mode || query);

  return (
    <div className="min-h-[100dvh] bg-[#0A0E16] text-[#F3EDE2]">
      <header className="sticky top-0 z-20 border-b border-[rgba(243,237,226,0.12)] bg-[#0A0E16]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <Image src="/logo.svg" alt="" width={24} height={28} />
            <span className="font-playfair text-[20px] font-medium">NyayLink</span>
          </Link>
          <nav className="flex items-center gap-4 text-[14px]" aria-label="Directory">
            <Link href="/" className="hidden text-[#A39B8C] hover:text-[#F3EDE2] sm:inline">Home</Link>
            <Link href="/ask" className="text-[#A39B8C] hover:text-[#F3EDE2]">Ask a question</Link>
            <Link href="/login" className="rounded-full border border-[#C9A46A] px-4 py-1.5 text-[#E9CFA0] transition-colors hover:bg-[#C9A46A] hover:text-[#0A0E16]">Sign in</Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
        <p className="text-[12px] uppercase tracking-[0.2em] text-[#C9A46A]">Directory</p>
        <h1 className="mt-3 font-playfair text-[32px] font-medium leading-tight sm:text-[42px]">Find an advocate</h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[#A39B8C]">
          A neutral list. Order is newest first, never paid. NyayLink is in demo mode: profiles below are either
          sample data or demo sign-ups, and none has been verified with a Bar Council yet.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-3 rounded-xl border border-[rgba(243,237,226,0.12)] bg-[#111724] p-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block">
            <span className="mb-1.5 block text-[12.5px] text-[#A39B8C]">Name or city</span>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. Chennai" className={`${selectCls} placeholder:text-[#A39B8C]/70`} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[12.5px] text-[#A39B8C]">Practice area</span>
            <select value={area} onChange={(e) => setParam('category', e.target.value)} className={selectCls}>
              <option value="">Any</option>
              {PRACTICE_AREAS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[12.5px] text-[#A39B8C]">Language</span>
            <select value={language} onChange={(e) => setParam('lang', e.target.value)} className={selectCls}>
              <option value="">Any</option>
              {LANGUAGE_OPTIONS.map((l) => <option key={l.code} value={l.code} lang={l.code}>{l.label}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[12.5px] text-[#A39B8C]">Consultation mode</span>
            <select value={mode} onChange={(e) => setParam('mode', e.target.value)} className={selectCls}>
              <option value="">Any</option>
              {CONSULTATION_MODES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
          </label>
        </div>

        <div className="mt-8" aria-live="polite" aria-busy={lawyers === null}>
          {error ? (
            <div className="rounded-xl border border-[#E07A5F]/40 p-8 text-center">
              <p className="text-[15px]">The directory could not be loaded.</p>
              <button type="button" onClick={load} className="mt-4 text-[14px] text-[#C9A46A] underline-offset-4 hover:underline">Try again</button>
            </div>
          ) : lawyers === null ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {[0, 1, 2, 3].map((i) => <div key={i} className="h-60 animate-pulse rounded-xl bg-[#111724]" />)}
            </div>
          ) : lawyers.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[rgba(243,237,226,0.16)] px-6 py-14 text-center">
              <p className="font-playfair text-[22px]">No advocates match these filters.</p>
              <p className="mt-2 text-[14px] text-[#A39B8C]">Try a different language or remove a filter.</p>
              {hasFilters && (
                <button type="button" onClick={() => { setQuery(''); router.replace(pathname, { scroll: false }); }}
                  className="mt-5 text-[14px] text-[#C9A46A] underline-offset-4 hover:underline">
                  Clear all filters
                </button>
              )}
            </div>
          ) : (
            <>
              <p className="mb-4 text-[13px] text-[#A39B8C]">{lawyers.length} {lawyers.length === 1 ? 'advocate' : 'advocates'}</p>
              <ul className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
                {lawyers.map((l) => (
                  <LawyerCard key={l.id} lawyer={l} open={openId === l.id} onToggle={() => setOpenId(openId === l.id ? null : l.id)} />
                ))}
              </ul>
            </>
          )}
        </div>
        <p className="mt-12 text-center text-[12px] text-[#A39B8C]">General information, not legal advice.</p>
      </main>
      <Toaster />
    </div>
  );
}

function StatusLabel({ status }: { status: Lawyer['verificationStatus'] }) {
  const text =
    status === 'checked_demo'
      ? 'Demo sign-up · enrollment auto-approved, not verified'
      : status === 'verified'
        ? 'Enrollment verified'
        : status === 'pending'
          ? 'Enrollment check pending'
          : 'Sample profile · not a real advocate';
  return (
    <span className="inline-block rounded-full border border-[rgba(243,237,226,0.14)] px-2.5 py-1 text-[11.5px] text-[#A39B8C]">
      {text}
    </span>
  );
}

function LawyerCard({ lawyer: l, open, onToggle }: { lawyer: Lawyer; open: boolean; onToggle: () => void }) {
  const [mode, setMode] = useState(l.modes[0] ?? '');
  const years = new Date().getFullYear() - l.enrollmentYear;
  return (
    <li className="flex flex-col rounded-xl border border-[rgba(243,237,226,0.12)] bg-[#111724] p-6">
      <div className="flex items-start gap-4">
        <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[rgba(201,164,106,0.4)] bg-[rgba(201,164,106,0.06)] font-playfair text-[17px] text-[#E9CFA0]">
          {l.name.replace(/^(adv\.?|advocate|dr\.?|mr\.?|ms\.?|mrs\.?)\s+/i, '').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-playfair text-[22px] font-medium leading-snug">{l.name}</h2>
          <p className="mt-1 text-[13.5px] text-[#A39B8C]">
            {l.city} · enrolled {l.enrollmentYear}{years > 0 ? ` (${years} yrs)` : ''}
          </p>
        </div>
        <span className="shrink-0 pt-1 font-mono text-[11.5px] text-[#C9A46A]">{l.enrollmentNumber}</span>
      </div>
      <p className="mt-3 text-[12.5px] text-[#A39B8C]">{barCouncilName(l.barCouncil)}</p>
      <div className="mt-3"><StatusLabel status={l.verificationStatus} /></div>

      <div className="mt-5 flex flex-wrap gap-1.5">
        {l.practiceAreas.map((p) => (
          <span key={p} className="rounded-full border border-[rgba(201,164,106,0.3)] px-2.5 py-1 text-[12.5px] text-[#E9CFA0]">{practiceAreaLabel(p)}</span>
        ))}
      </div>
      <dl className="mt-5 space-y-2 border-t border-[rgba(243,237,226,0.08)] pt-4 text-[13.5px]">
        <div className="flex gap-2"><dt className="w-[104px] shrink-0 text-[#A39B8C]">Languages</dt><dd>{l.languages.map(languageLabel).join(', ')}</dd></div>
        <div className="flex gap-2"><dt className="w-[104px] shrink-0 text-[#A39B8C]">Modes</dt><dd>{l.modes.map((m) => CONSULTATION_MODES.find((c) => c.id === m)?.label ?? m).join(', ')}</dd></div>
        <div className="flex gap-2"><dt className="w-[104px] shrink-0 text-[#A39B8C]">Indicative fee</dt><dd className="font-medium text-[#E9CFA0]">₹{l.feeInr.toLocaleString('en-IN')}</dd></div>
      </dl>

      <div className="mt-auto pt-6">
        <button type="button" onClick={onToggle} aria-expanded={open}
          className="h-11 w-full rounded-lg border border-[#C9A46A] text-[14px] text-[#C9A46A] transition-colors hover:bg-[rgba(201,164,106,0.08)]">
          {open ? 'Close' : 'Request a consultation'}
        </button>
        {open && (
          <div className="nl-fade-in mt-4 rounded-lg border border-[rgba(243,237,226,0.12)] bg-[#0E1420] p-4">
            <p className="text-[13px] leading-relaxed text-[#A39B8C]">
              Demo only: no request is sent and the advocate is not contacted. Booking opens once the backend is connected.
            </p>
            <fieldset className="mt-3">
              <legend className="mb-2 text-[12.5px] text-[#A39B8C]">Preferred mode</legend>
              <div className="flex flex-wrap gap-2">
                {l.modes.map((m) => (
                  <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}
                    className={`h-9 rounded-full border px-3 text-[13px] ${mode === m ? 'border-[#C9A46A] bg-[rgba(201,164,106,0.08)] text-[#C9A46A]' : 'border-[rgba(243,237,226,0.12)] text-[#A39B8C] hover:text-[#F3EDE2]'}`}>
                    {CONSULTATION_MODES.find((c) => c.id === m)?.label ?? m}
                  </button>
                ))}
              </div>
            </fieldset>
            <button type="button"
              onClick={() => { toast('Demo: request not sent. Nothing left this device.'); onToggle(); }}
              className="mt-4 h-11 w-full rounded-lg bg-[#C9A46A] text-[14px] font-medium text-[#0A0E16] hover:bg-[#D4B47E]">
              Try the demo request
            </button>
          </div>
        )}
      </div>
    </li>
  );
}
