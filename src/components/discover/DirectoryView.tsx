'use client';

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
import { Navbar } from '@/components/Navbar';
import { englishFromHindi } from '@/lib/i18n/hi/names';
import { useT } from '@/lib/i18n/locale';

/** Fee ceilings offered in the filter, in rupees. */
const FEE_STEPS = [1000, 2000, 3000, 5000];

const selectCls =
  'h-11 w-full appearance-none rounded-lg border border-[rgba(31,26,18,0.12)] bg-[#F4EEE2] px-3 text-[14px] text-[#1F1A12] outline-none focus:border-[#8F6A2A] [&>option]:bg-[#F4EEE2]';

export function DirectoryView() {
  const t = useT();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const area = resolvePracticeArea(params.get('category')) ?? '';
  const langParam = params.get('lang');
  const language = langParam ? resolveLanguage(langParam).code : '';
  const mode = params.get('mode') ?? '';
  const city = params.get('city') ?? '';
  const maxFeeParam = Number(params.get('maxFee'));
  const maxFee = FEE_STEPS.includes(maxFeeParam) ? maxFeeParam : 0;
  const [query, setQuery] = useState(params.get('q') ?? '');

  const [lawyers, setLawyers] = useState<Lawyer[] | null>(null);
  const [error, setError] = useState(false);
  const [cities, setCities] = useState<string[]>([]);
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
      .listLawyers({
        city: city || null,
        maxFeeInr: maxFee || null,
        practiceArea: area || null,
        language: language || null,
        mode: mode || null,
        query: englishFromHindi(query),
      })
      .then(setLawyers)
      .catch(() => setError(true));
  }, [city, maxFee, area, language, mode, query]);

  // The city list comes from every listed advocate, so it also includes cities from demo sign-ups.
  useEffect(() => {
    api
      .listLawyers()
      .then((all) => {
        const byKey = new Map<string, string>();
        for (const l of all) {
          const name = l.city.trim();
          if (name && !byKey.has(name.toLowerCase())) byKey.set(name.toLowerCase(), name);
        }
        setCities([...byKey.values()].sort((a, b) => a.localeCompare(b, 'en')));
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const id = window.setTimeout(load, query ? 250 : 0);
    return () => window.clearTimeout(id);
  }, [load, query]);

  const hasFilters = !!(city || maxFee || area || language || mode || query);
  // A city picked through a link stays selectable even if no listed advocate is there.
  const cityOptions = city && !cities.some((c) => c.toLowerCase() === city.toLowerCase()) ? [...cities, city] : cities;

  return (
    <div className="min-h-[100dvh] bg-[#FAF6EE] text-[#1F1A12]">
      <Navbar />

      <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
        <p className="text-[12px] uppercase tracking-[0.2em] text-[#8F6A2A]">{t('Directory')}</p>
        <h1 className="mt-3 font-playfair text-[32px] font-medium leading-tight sm:text-[42px]">{t('Find an advocate')}</h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[#6A6154]">
          {t('A neutral list. Order is newest first, never paid. NyayLink is in demo mode: profiles below are either sample data or demo sign-ups, and none has been verified with a Bar Council yet.')}
        </p>

        <div className="mt-8 grid grid-cols-1 gap-3 rounded-xl border border-[rgba(31,26,18,0.12)] bg-[#FFFFFF] p-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block">
            <span className="mb-1.5 block text-[12.5px] text-[#6A6154]">{t('City')}</span>
            <select value={city} onChange={(e) => setParam('city', e.target.value)} className={selectCls}>
              <option value="">{t('Any')}</option>
              {cityOptions.map((c) => <option key={c} value={c}>{t.opt(c)}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[12.5px] text-[#6A6154]">{t('Name')}</span>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('e.g. Ananya Sharma')} className={`${selectCls} placeholder:text-[#6A6154]/70`} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[12.5px] text-[#6A6154]">{t('Practice area')}</span>
            <select value={area} onChange={(e) => setParam('category', e.target.value)} className={selectCls}>
              <option value="">{t('Any')}</option>
              {PRACTICE_AREAS.map((p) => <option key={p.id} value={p.id}>{t(p.label)}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[12.5px] text-[#6A6154]">{t('Language')}</span>
            <select value={language} onChange={(e) => setParam('lang', e.target.value)} className={selectCls}>
              <option value="">{t('Any')}</option>
              {LANGUAGE_OPTIONS.map((l) => <option key={l.code} value={l.code} lang={l.code}>{l.label}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[12.5px] text-[#6A6154]">{t('Consultation mode')}</span>
            <select value={mode} onChange={(e) => setParam('mode', e.target.value)} className={selectCls}>
              <option value="">{t('Any')}</option>
              {CONSULTATION_MODES.map((m) => <option key={m.id} value={m.id}>{t(m.label)}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[12.5px] text-[#6A6154]">{t('Indicative fee up to')}</span>
            <select value={maxFee || ''} onChange={(e) => setParam('maxFee', e.target.value)} className={selectCls}>
              <option value="">{t('Any')}</option>
              {FEE_STEPS.map((f) => <option key={f} value={f}>{t('Up to ₹{amount}', { amount: f.toLocaleString('en-IN') })}</option>)}
            </select>
          </label>
        </div>

        <div className="mt-8" aria-live="polite" aria-busy={lawyers === null}>
          {error ? (
            <div className="rounded-xl border border-[#B4452B]/40 p-8 text-center">
              <p className="text-[15px]">{t('The directory could not be loaded.')}</p>
              <button type="button" onClick={load} className="mt-4 text-[14px] text-[#8F6A2A] underline-offset-4 hover:underline">{t('Try again')}</button>
            </div>
          ) : lawyers === null ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {[0, 1, 2, 3].map((i) => <div key={i} className="h-60 animate-pulse rounded-xl bg-[#FFFFFF]" />)}
            </div>
          ) : lawyers.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[rgba(31,26,18,0.16)] px-6 py-14 text-center">
              <p className="font-playfair text-[22px]">{t('No advocates match these filters.')}</p>
              <p className="mt-2 text-[14px] text-[#6A6154]">{t('Try a different city, fee or language, or remove a filter.')}</p>
              {hasFilters && (
                <button type="button" onClick={() => { setQuery(''); router.replace(pathname, { scroll: false }); }}
                  className="mt-5 text-[14px] text-[#8F6A2A] underline-offset-4 hover:underline">
                  {t('Clear all filters')}
                </button>
              )}
            </div>
          ) : (
            <>
              <p className="mb-4 text-[13px] text-[#6A6154]">{lawyers.length} {lawyers.length === 1 ? t('advocate') : t('advocates')}</p>
              <ul className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
                {lawyers.map((l) => (
                  <LawyerCard key={l.id} lawyer={l} open={openId === l.id} onToggle={() => setOpenId(openId === l.id ? null : l.id)} />
                ))}
              </ul>
            </>
          )}
        </div>
        <p className="mt-12 text-center text-[12px] text-[#6A6154]">{t('General information, not legal advice.')}</p>
      </main>
      <Toaster />
    </div>
  );
}

function StatusLabel({ status }: { status: Lawyer['verificationStatus'] }) {
  const t = useT();
  const text =
    status === 'checked_demo'
      ? t('Demo sign-up · enrollment auto-approved, not verified')
      : status === 'verified'
        ? t('Enrollment verified')
        : status === 'pending'
          ? t('Enrollment check pending')
          : t('Sample profile · not a real advocate');
  return (
    <span className="inline-block rounded-full border border-[rgba(31,26,18,0.14)] px-2.5 py-1 text-[11.5px] text-[#6A6154]">
      {text}
    </span>
  );
}

function LawyerCard({ lawyer: l, open, onToggle }: { lawyer: Lawyer; open: boolean; onToggle: () => void }) {
  const t = useT();
  const [mode, setMode] = useState(l.modes[0] ?? '');
  const years = new Date().getFullYear() - l.enrollmentYear;
  return (
    <li className="flex flex-col rounded-xl border border-[rgba(31,26,18,0.12)] bg-[#FFFFFF] p-6">
      <div className="flex items-start gap-4">
        <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[rgba(143,106,42,0.4)] bg-[rgba(143,106,42,0.06)] font-playfair text-[17px] text-[#7A5820]">
          {l.name.replace(/^(adv\.?|advocate|dr\.?|mr\.?|ms\.?|mrs\.?)\s+/i, '').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-playfair text-[22px] font-medium leading-snug">{t.opt(l.name)}</h2>
          <p className="mt-1 text-[13.5px] text-[#6A6154]">
            {t.opt(l.city)} · {t('enrolled {year}', { year: l.enrollmentYear })}{years > 0 ? ` (${t('{n} yrs', { n: years })})` : ''}
          </p>
        </div>
        <span className="shrink-0 pt-1 font-mono text-[11.5px] text-[#8F6A2A]">{l.enrollmentNumber}</span>
      </div>
      <p className="mt-3 text-[12.5px] text-[#6A6154]">{t(barCouncilName(l.barCouncil))}</p>
      <div className="mt-3"><StatusLabel status={l.verificationStatus} /></div>

      <div className="mt-5 flex flex-wrap gap-1.5">
        {l.practiceAreas.map((p) => (
          <span key={p} className="rounded-full border border-[rgba(143,106,42,0.3)] px-2.5 py-1 text-[12.5px] text-[#7A5820]">{t(practiceAreaLabel(p))}</span>
        ))}
      </div>
      <dl className="mt-5 space-y-2 border-t border-[rgba(31,26,18,0.08)] pt-4 text-[13.5px]">
        <div className="flex gap-2"><dt className="w-[104px] shrink-0 text-[#6A6154]">{t('Languages')}</dt><dd>{l.languages.map(languageLabel).join(', ')}</dd></div>
        <div className="flex gap-2"><dt className="w-[104px] shrink-0 text-[#6A6154]">{t('Modes')}</dt><dd>{l.modes.map((m) => t(CONSULTATION_MODES.find((c) => c.id === m)?.label ?? m)).join(', ')}</dd></div>
        <div className="flex gap-2"><dt className="w-[104px] shrink-0 text-[#6A6154]">{t('Indicative fee')}</dt><dd className="font-medium text-[#7A5820]">₹{l.feeInr.toLocaleString('en-IN')}</dd></div>
      </dl>

      <div className="mt-auto pt-6">
        <button type="button" onClick={onToggle} aria-expanded={open}
          className="h-11 w-full rounded-lg border border-[#8F6A2A] text-[14px] text-[#8F6A2A] transition-colors hover:bg-[rgba(143,106,42,0.08)]">
          {open ? t('Close') : t('Request a consultation')}
        </button>
        {open && (
          <div className="nl-fade-in mt-4 rounded-lg border border-[rgba(31,26,18,0.12)] bg-[#F4EEE2] p-4">
            <p className="text-[13px] leading-relaxed text-[#6A6154]">
              {t('Demo only: no request is sent and the advocate is not contacted. Booking opens once the backend is connected.')}
            </p>
            <fieldset className="mt-3">
              <legend className="mb-2 text-[12.5px] text-[#6A6154]">{t('Preferred mode')}</legend>
              <div className="flex flex-wrap gap-2">
                {l.modes.map((m) => (
                  <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}
                    className={`h-9 rounded-full border px-3 text-[13px] ${mode === m ? 'border-[#8F6A2A] bg-[rgba(143,106,42,0.08)] text-[#8F6A2A]' : 'border-[rgba(31,26,18,0.12)] text-[#6A6154] hover:text-[#1F1A12]'}`}>
                    {t(CONSULTATION_MODES.find((c) => c.id === m)?.label ?? m)}
                  </button>
                ))}
              </div>
            </fieldset>
            <button type="button"
              onClick={() => { toast(t('Demo: request not sent. Nothing left this device.')); onToggle(); }}
              className="mt-4 h-11 w-full rounded-lg bg-[#8F6A2A] text-[14px] font-medium text-[#FFFDF8] hover:bg-[#7A5A22]">
              {t('Try the demo request')}
            </button>
          </div>
        )}
      </div>
    </li>
  );
}
