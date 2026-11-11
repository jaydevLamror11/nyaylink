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
import { Checkbox } from '@/components/auth/controls';
import { Navbar } from '@/components/Navbar';
import { englishFromHindi } from '@/lib/i18n/hi/names';
import { useT } from '@/lib/i18n/locale';
import { Search, SearchX, SlidersHorizontal } from 'lucide-react';
import { buttonClass, chipClass, fieldCls } from '@/components/primitives/styles';
import { Notice } from '@/components/primitives/Notice';
import { SkeletonRows } from '@/components/primitives/Skeleton';
import { EmptyState } from '@/components/primitives/EmptyState';

/** Fee ceilings offered in the filter, in rupees. */
const FEE_STEPS = [1000, 2000, 3000, 5000];

const selectCls = `${fieldCls} appearance-none [&>option]:bg-raised`;

export function DirectoryView() {
  const t = useT();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const area = resolvePracticeArea(params.get('category')) ?? '';
  const langParam = params.get('lang');
  const language = langParam ? resolveLanguage(langParam).code : '';
  const mode = params.get('mode') ?? '';
  const rank = params.get('rank') === 'true'; // set by the /ask handoff: category and language rank instead of filter
  const city = params.get('city') ?? '';
  const maxFeeParam = Number(params.get('maxFee'));
  const maxFee = FEE_STEPS.includes(maxFeeParam) ? maxFeeParam : 0;
  const [query, setQuery] = useState(params.get('q') ?? '');

  const [lawyers, setLawyers] = useState<Lawyer[] | null>(null);
  const [error, setError] = useState(false);
  const [cities, setCities] = useState<string[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const setParam = useCallback(
    (key: string, value: string) => {
      const q = new URLSearchParams(params.toString());
      if (value) q.set(key, value);
      else q.delete(key);
      if (key === 'category' || key === 'lang') q.delete('rank'); // an explicit choice becomes a hard filter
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
        rank,
      })
      .then(setLawyers)
      .catch(() => setError(true));
  }, [city, maxFee, area, language, mode, query, rank]);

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

  const activeFilters = [city, maxFee, area, language, mode].filter(Boolean).length;

  return (
    <div className="min-h-[100dvh] bg-paper text-ink">
      <Navbar />

      <main id="main-content" className="mx-auto max-w-page px-5 py-10 sm:px-8 sm:py-14">
        <header className="max-w-prose">
          <h1 className="font-display text-h1 font-medium">{t('Find an advocate')}</h1>
          <p className="mt-4 text-small text-muted">
            {t('A neutral list. Order is newest first, never paid. NyayLink is in demo mode: booking is a demonstration and no advocate is contacted.')}
          </p>
        </header>

        <section aria-label={t('Filters')} className="mt-8 border-y border-line py-5">
          <div className="flex items-end gap-3">
            <label className="block min-w-0 flex-1 sm:max-w-sm">
              <span className="mb-1.5 block text-caption text-muted">{t('Name')}</span>
              <span className="relative block">
                <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('e.g. Ananya Sharma')} className={`${fieldCls} pl-10`} />
              </span>
            </label>
            <button
              type="button"
              aria-expanded={filtersOpen}
              aria-controls="directory-filters"
              onClick={() => setFiltersOpen((o) => !o)}
              className={buttonClass({ variant: 'secondary', size: 'lg', className: 'shrink-0 lg:hidden' })}
            >
              <SlidersHorizontal aria-hidden className="h-4 w-4" />
              {t('Filters')}
              {activeFilters > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-bronze-deep px-1 text-caption text-on-accent">{activeFilters}</span>
              )}
            </button>
          </div>

          <div id="directory-filters" className={`${filtersOpen ? 'nl-fade-up grid' : 'hidden'} mt-4 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid lg:grid-cols-5`}>
            <label className="block">
              <span className="mb-1.5 block text-caption text-muted">{t('City')}</span>
              <select value={city} onChange={(e) => setParam('city', e.target.value)} className={selectCls}>
                <option value="">{t('Any')}</option>
                {cityOptions.map((c) => <option key={c} value={c}>{t.opt(c)}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-caption text-muted">{t('Practice area')}</span>
              <select value={area} onChange={(e) => setParam('category', e.target.value)} className={selectCls}>
                <option value="">{t('Any')}</option>
                {PRACTICE_AREAS.map((p) => <option key={p.id} value={p.id}>{t(p.label)}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-caption text-muted">{t('Language')}</span>
              <select value={language} onChange={(e) => setParam('lang', e.target.value)} className={selectCls}>
                <option value="">{t('Any')}</option>
                {LANGUAGE_OPTIONS.map((l) => <option key={l.code} value={l.code} lang={l.code}>{l.label}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-caption text-muted">{t('Consultation mode')}</span>
              <select value={mode} onChange={(e) => setParam('mode', e.target.value)} className={selectCls}>
                <option value="">{t('Any')}</option>
                {CONSULTATION_MODES.map((m) => <option key={m.id} value={m.id}>{t(m.label)}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-caption text-muted">{t('Indicative fee up to')}</span>
              <select value={maxFee || ''} onChange={(e) => setParam('maxFee', e.target.value)} className={selectCls}>
                <option value="">{t('Any')}</option>
                {FEE_STEPS.map((f) => <option key={f} value={f}>{t('Up to ₹{amount}', { amount: f.toLocaleString('en-IN') })}</option>)}
              </select>
            </label>
          </div>
        </section>

        <div className="mt-8" aria-live="polite" aria-busy={lawyers === null}>
          {error ? (
            <Notice tone="danger" role="alert">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p>{t('The directory could not be loaded.')}</p>
                <button type="button" onClick={load} className={buttonClass({ variant: 'secondary', size: 'sm' })}>{t('Try again')}</button>
              </div>
            </Notice>
          ) : lawyers === null ? (
            <SkeletonRows rows={4} label={t('Loading advocates')} />
          ) : lawyers.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title={t('No advocates match these filters.')}
              action={
                hasFilters ? (
                  <button type="button" onClick={() => { setQuery(''); router.replace(pathname, { scroll: false }); }} className={buttonClass({ variant: 'secondary', size: 'md' })}>
                    {t('Clear all filters')}
                  </button>
                ) : undefined
              }
            >
              {t('Try a different city, fee or language, or remove a filter.')}
            </EmptyState>
          ) : (
            <>
              <p className="mb-2 text-caption text-muted">{lawyers.length} {lawyers.length === 1 ? t('advocate') : t('advocates')}</p>
              <ul className="border-t border-line">
                {lawyers.map((l, i) => (
                  <LawyerRow key={l.id} index={i} lawyer={l} open={openId === l.id} onToggle={() => setOpenId(openId === l.id ? null : l.id)} />
                ))}
              </ul>
            </>
          )}
        </div>
        <p className="mt-12 text-center text-caption text-muted">{t('General information, not legal advice.')}</p>
      </main>
      <Toaster />
    </div>
  );
}

function StatusLabel({ status }: { status: Lawyer['verificationStatus'] }) {
  const t = useT();
  const text =
    status === 'verified'
      ? t('Enrollment verified')
      : status === 'pending'
        ? t('Enrollment check pending')
        : t('Enrollment not verified');
  return (
    <span className="inline-block rounded-full border border-line px-2.5 py-1 text-caption text-muted">
      {text}
    </span>
  );
}

function LawyerRow({ lawyer: l, open, onToggle, index }: { lawyer: Lawyer; open: boolean; onToggle: () => void; index: number }) {
  const t = useT();
  const [mode, setMode] = useState(l.modes[0] ?? '');
  const [consentContact, setConsentContact] = useState(false);
  const [consentSummary, setConsentSummary] = useState(false);
  const [hasIntake, setHasIntake] = useState(false);
  const [consentError, setConsentError] = useState(false);
  // The optional summary consent starts ticked only when the visitor came from an /ask intake.
  useEffect(() => {
    const has = !!window.sessionStorage.getItem('nyaylink:intake');
    setHasIntake(has);
    setConsentSummary(has);
  }, []);
  const years = new Date().getFullYear() - l.enrollmentYear;
  const initials = l.name.replace(/^(adv\.?|advocate|dr\.?|mr\.?|ms\.?|mrs\.?)\s+/i, '').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return (
    <li className="nl-fade-up border-b border-line py-7" style={{ animationDelay: `${Math.min(index, 6) * 40}ms` }}>
      <div className="grid gap-x-10 gap-y-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)_auto]">
        <div className="flex items-start gap-4">
          <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-bronze/40 bg-sunk font-display text-lead text-bronze-deep">
            {initials}
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-h3 font-medium">{t.opt(l.name)}</h2>
            <p className="mt-1 text-small text-muted">
              {t.opt(l.city)} · {t('enrolled {year}', { year: l.enrollmentYear })}{years > 0 ? ` (${t('{n} yrs', { n: years })})` : ''}
            </p>
            <p className="mt-1 text-caption text-muted">
              <span className="font-mono">{l.enrollmentNumber}</span> · {t(barCouncilName(l.barCouncil))}
            </p>
            <div className="mt-3"><StatusLabel status={l.verificationStatus} /></div>
          </div>
        </div>

        <div className="min-w-0">
          <p className="text-small text-bronze-deep">{l.practiceAreas.map((p) => t(practiceAreaLabel(p))).join(' · ')}</p>
          <dl className="mt-3 space-y-1.5 text-small">
            <div className="flex gap-3"><dt className="w-24 shrink-0 text-muted">{t('Languages')}</dt><dd>{l.languages.map(languageLabel).join(', ')}</dd></div>
            <div className="flex gap-3"><dt className="w-24 shrink-0 text-muted">{t('Modes')}</dt><dd>{l.modes.map((m) => t(CONSULTATION_MODES.find((c) => c.id === m)?.label ?? m)).join(', ')}</dd></div>
          </dl>
        </div>

        <div className="flex items-center justify-between gap-5 lg:flex-col lg:items-end lg:justify-start">
          <div className="lg:text-right">
            <p className="text-caption text-muted">{t('Indicative fee')}</p>
            <p className="font-display text-h3 text-ink">₹{l.feeInr.toLocaleString('en-IN')}</p>
          </div>
          <button type="button" onClick={onToggle} aria-expanded={open} className={buttonClass({ variant: 'secondary', size: 'md' })}>
            {open ? t('Close') : t('Request a consultation')}
          </button>
        </div>
      </div>

      {open && (
        <div className="nl-fade-up mt-5 rounded-panel border border-line bg-sunk p-4 sm:p-5">
          <p className="text-small text-muted">
            {t('Demo only: no request is sent and the advocate is not contacted. Booking opens once the backend is connected.')}
          </p>
          <fieldset className="mt-4">
            <legend className="mb-2 text-caption text-muted">{t('Preferred mode')}</legend>
            <div className="flex flex-wrap gap-2">
              {l.modes.map((m) => (
                <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className={chipClass(mode === m)}>
                  {t(CONSULTATION_MODES.find((c) => c.id === m)?.label ?? m)}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="mt-4 space-y-3">
            <Checkbox
              id={`consent-contact-${l.id}`}
              checked={consentContact}
              onChange={(v) => { setConsentContact(v); if (v) setConsentError(false); }}
              error={consentError ? t('Please agree to share your contact details to request a consultation.') : undefined}
            >
              {t('Share my name and phone number with this advocate so they can arrange the consultation.')}
            </Checkbox>
            {hasIntake && (
              <Checkbox id={`consent-summary-${l.id}`} checked={consentSummary} onChange={setConsentSummary}>
                {t('Also share my case summary from NyayLink AI.')}
              </Checkbox>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              if (!consentContact) { setConsentError(true); return; }
              toast(t('Demo: request not sent. Nothing left this device.'));
              onToggle();
            }}
            className={buttonClass({ variant: 'primary', size: 'md', className: 'mt-4' })}
          >
            {t('Try the demo request')}
          </button>
        </div>
      )}
    </li>
  );
}
