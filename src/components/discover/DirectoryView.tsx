'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { api, DIRECTORY_PAGE_SIZE, USE_MOCKS, type Lawyer } from '@/lib/api';
import { PITCH_LAWYER, isPitchSession } from '@/lib/api/pitch-demo';
import { useSession } from '@/lib/auth/use-session';
import { barCouncilName } from '@/lib/constants/bar-councils';
import { cityKey, cityLabel } from '@/lib/directory/city';
import {
  CONSULTATION_MODES,
  PRACTICE_AREAS,
  practiceAreaLabel,
  resolvePracticeArea,
} from '@/lib/constants/practice-areas';
import { resolveLanguage } from '@/lib/languages';
import { LANGUAGE_OPTIONS, languageLabel } from '@/lib/language-options';
import Link from 'next/link';
import { AdvocateMonogram } from '@/components/booking/AdvocateMonogram';
import { Navbar } from '@/components/Navbar';
import { englishFromHindi } from '@/lib/i18n/hi/names';
import { reasonText } from '@/lib/i18n/reasons';
import { useLocale, useT } from '@/lib/i18n/locale';
import { istDateTime } from '@/lib/booking/ist';
import { Search, SearchX, SlidersHorizontal } from 'lucide-react';
import { buttonClass, fieldCls } from '@/components/primitives/styles';
import { Notice } from '@/components/primitives/Notice';
import { SkeletonRows } from '@/components/primitives/Skeleton';
import { EmptyState } from '@/components/primitives/EmptyState';

/** Fee ceilings offered in the filter, in rupees. */
const FEE_STEPS = [1000, 2000, 3000, 5000];

const selectCls = `${fieldCls} appearance-none [&>option]:bg-raised`;

type DirectoryPage = { items: Lawyer[]; total: number };
type DirectoryResult = { key: string; data: DirectoryPage | null };

export function DirectoryView({ initial }: { initial?: DirectoryPage & { cities: string[] } }) {
  const t = useT();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const area = resolvePracticeArea(params.get('category')) ?? '';
  const langParam = params.get('lang');
  const language = langParam ? resolveLanguage(langParam).code : '';
  const mode = params.get('mode') ?? '';
  const rank = params.get('rank') === 'true';
  const city = cityLabel(params.get('city') ?? '');
  const requestedPage = Number(params.get('page'));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage <= 10000 ? requestedPage : 1;
  const maxFeeParam = Number(params.get('maxFee'));
  const maxFee = FEE_STEPS.includes(maxFeeParam) ? maxFeeParam : 0;
  const [query, setQuery] = useState(params.get('q') ?? '');

  const session = useSession({ showPublicOnError: true });
  const showDemoLawyer = session?.role === 'client' && isPitchSession(session);
  const [retry, setRetry] = useState(0);
  const key = JSON.stringify([city, maxFee, area, language, mode, query, rank, page, retry]);
  const initialPage = params.toString() === '' ? initial : undefined;
  const initialKey = useRef(initialPage ? key : null);
  const [result, setResult] = useState<DirectoryResult | null>(initialPage ? { key, data: initialPage } : null);
  const [cities, setCities] = useState<string[]>(initial?.cities ?? []);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const setParam = (name: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (name !== 'page') next.delete('page');
    if (value) next.set(name, value);
    else next.delete(name);
    const search = next.toString();
    router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
  };

  useEffect(() => {
    if (initialKey.current === key) return;
    initialKey.current = null;
    let active = true;
    const timer = window.setTimeout(() => {
      api.searchLawyers({
        city: city || null,
        maxFeeInr: maxFee || null,
        practiceArea: area || null,
        language: language || null,
        mode: mode || null,
        query: englishFromHindi(query),
        rank,
        page,
      })
        .then((data) => { if (active) setResult({ key, data }); })
        .catch(() => { if (active) setResult({ key, data: null }); });
    }, query ? 250 : 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [key, city, maxFee, area, language, mode, query, rank, page]);

  // The city list is its own small request, made at the same time as the list itself.
  useEffect(() => {
    if (initial?.cities.length) return;
    api.listCities().then(setCities).catch(() => undefined);
  }, [initial]);

  const current = result?.key === key ? result : null;
  const lawyers = current?.data?.items;
  const total = current?.data?.total ?? 0;
  const pages = Math.min(10000, Math.ceil(total / DIRECTORY_PAGE_SIZE));
  const isRanking = rank && !!(city || area || language);
  const hasSearchCriteria = !!(city || maxFee || area || language || mode || query.trim());
  // A city picked through a link stays selectable even if no listed advocate is there.
  const canonicalCity = cities.find((option) => cityKey(option) === cityKey(city));
  const cityOptions = city && !canonicalCity ? [...cities, city] : cities;

  const activeFilters = [city, maxFee, area, language, mode].filter(Boolean).length;

  return (
    <div className="min-h-[100dvh] bg-paper text-ink">
      <Navbar />

      <main id="main-content" className="mx-auto max-w-page px-5 py-10 sm:px-8 sm:py-14">
        <header className="max-w-prose">
          <h1 className="font-display text-h1 font-medium">{t('Find an advocate')}</h1>
          <p className="mt-4 text-small text-muted">
            {isRanking ? t('Ranked by how well each advocate fits your question. Order is never paid.') : t('A neutral list. Order is newest first, never paid.')}
            {rank && ` ${t('City is a preference. Advocates from other cities may also appear.')}`}
            {USE_MOCKS && ` ${t('NyayLink is in demo mode: booking is a demonstration and no advocate is contacted.')}`}
          </p>
        </header>

        {showDemoLawyer && (
          <section aria-labelledby="demo-lawyer-title" className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-panel border border-bronze/40 bg-raised p-5">
            <div>
              <h2 id="demo-lawyer-title" className="font-display text-h3">{PITCH_LAWYER.name}</h2>
              <p className="mt-1 text-small text-muted">Practice booking a consultation and review the request in the demo lawyer’s portal.</p>
            </div>
            <Link href={'/lawyers/' + PITCH_LAWYER.id} className={buttonClass({ size: 'md' })}>Book demo lawyer</Link>
          </section>
        )}

        <section aria-label={t('Filters')} className="mt-8 border-y border-line py-5">
          <div className="flex items-end gap-3">
            <label className="block min-w-0 flex-1 sm:max-w-sm">
              <span className="mb-1.5 block text-caption text-muted">{t('Name')}</span>
              <span className="relative block">
                <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input value={query} onChange={(e) => { setQuery(e.target.value); if (page > 1) setParam('page', ''); }} placeholder={t('e.g. Ananya Sharma')} className={`${fieldCls} pl-10`} />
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
              <span className="mb-1.5 block text-caption text-muted">{t(rank ? 'City preference' : 'City')}</span>
              <select value={canonicalCity ?? city} onChange={(e) => setParam('city', e.target.value)} className={selectCls}>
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

        <div className="mt-8" aria-live="polite" aria-busy={!current}>
          {current && !current.data ? (
            <Notice tone="danger" role="alert">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p>{t('The directory could not be loaded.')}</p>
                <button type="button" onClick={() => setRetry((attempt) => attempt + 1)} className={buttonClass({ variant: 'secondary', size: 'sm' })}>{t('Try again')}</button>
              </div>
            </Notice>
          ) : !lawyers ? (
            <SkeletonRows rows={4} label={t('Loading advocates')} />
          ) : lawyers.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title={total > 0 ? t('No advocates on this page.') : hasSearchCriteria ? t('No advocates match your search.') : t('No advocates are listed right now.')}
              action={
                total > 0 ? (
                  <button type="button" onClick={() => setParam('page', '')} className={buttonClass({ variant: 'secondary', size: 'md' })}>
                    {t('Back to first page')}
                  </button>
                ) : !rank && city ? (
                  <button type="button" onClick={() => setParam('city', '')} className={buttonClass({ variant: 'secondary', size: 'md' })}>
                    {t('Clear city')}
                  </button>
                ) : hasSearchCriteria ? (
                  <button type="button" onClick={() => { setQuery(''); router.replace(pathname, { scroll: false }); }} className={buttonClass({ variant: 'secondary', size: 'md' })}>
                    {t('Clear all filters')}
                  </button>
                ) : (
                  <a href="tel:15100" className={buttonClass({ variant: 'secondary', size: 'md' })}>
                    {t('Call NALSA at 15100')}
                  </a>
                )
              }
            >
              {total > 0 ? null : !rank && city ? t('Clear the city to search other locations with the same filters.') : hasSearchCriteria
                ? t('Try a different name or clear your filters to see all available profiles.')
                : t('For free legal aid, call the National Legal Services Authority’s toll-free helpline.')}
            </EmptyState>
          ) : (
            <>
              <p className="mb-2 text-caption text-muted">{total} {total === 1 ? t('advocate') : t('advocates')}</p>
              <ul className="border-t border-line">
                {lawyers.map((l, i) => (
                  <LawyerRow key={l.id} index={i} lawyer={l} />
                ))}
              </ul>
              {pages > 1 && (
                <nav aria-label={t('Directory pages')} className="mt-5 flex items-center justify-center gap-3">
                  <button type="button" disabled={page === 1} onClick={() => setParam('page', page === 2 ? '' : String(page - 1))} className={buttonClass({ variant: 'secondary', size: 'md' })}>{t('Previous page')}</button>
                  <span className="text-caption text-muted">{t('Page {page} of {total}', { page, total: pages })}</span>
                  <button type="button" disabled={page >= pages} onClick={() => setParam('page', String(page + 1))} className={buttonClass({ variant: 'secondary', size: 'md' })}>{t('Next page')}</button>
                </nav>
              )}
            </>
          )}
        </div>
        <p className="mt-12 text-center text-caption text-muted">{t('General information, not legal advice.')}</p>
      </main>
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

function LawyerRow({ lawyer: l, index }: { lawyer: Lawyer; index: number }) {
  const t = useT();
  const { locale } = useLocale();
  const years = l.enrollmentYear > 0 ? new Date().getFullYear() - l.enrollmentYear : 0;
  const href = `/lawyers/${encodeURIComponent(l.slug ?? l.id)}`;
  const displayName = l.name ? t.opt(l.name) : `Name pending review (p. ${l.demoPage ?? '?'})`;
  return (
    <li className="nl-fade-up border-b border-line py-7" style={{ animationDelay: `${Math.min(index, 6) * 40}ms` }}>
      <div className="grid gap-x-10 gap-y-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)_auto]">
        <div className="flex items-start gap-4">
          <AdvocateMonogram name={l.name} photoUrl={l.photoUrl} size="md" />
          <div className="min-w-0">
            <h2 className="font-display text-h3 font-medium">
              <Link href={href} className="rounded-sm hover:text-bronze-deep hover:underline underline-offset-4">{displayName}</Link>
            </h2>
            <p className="mt-1 text-small text-muted">
              {t.opt(l.city)}
              {l.enrollmentYear > 0 && ` · ${t('enrolled {year}', { year: l.enrollmentYear })}${years > 0 ? ` (${t('{n} yrs', { n: years })})` : ''}`}
              {l.isLocalDemoImport && l.demoPage ? ` · Scan p.${l.demoPage}` : ''}
            </p>
            {l.enrollmentNumber && (
              <p className="mt-1 text-caption text-muted">
                <span className="font-mono">{l.enrollmentNumber}</span> · {t(barCouncilName(l.barCouncil))}
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {l.isLocalDemoImport ? (
                <span className="inline-block rounded-full border border-line px-2.5 py-1 text-caption text-muted">
                  Local demo import (unverified)
                </span>
              ) : (
                <StatusLabel status={l.verificationStatus} />
              )}
              {l.isLocalDemoImport && l.demoFlags && l.demoFlags.length > 0 && (
                <span className="inline-block rounded-full border border-warning/40 bg-warning/[0.08] px-2.5 py-1 text-caption text-ink-soft">
                  Flagged for review
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="min-w-0">
          {l.isLocalDemoImport && l.demoTopics && l.demoTopics.length > 0 ? (
            <div>
              <p className="text-caption text-muted">Demo practice areas</p>
              <p className="mt-0.5 text-small text-bronze-deep">{l.demoTopics.join(' · ')}</p>
              <p className="mt-0.5 text-caption text-muted">
                {l.practiceAreas.map((p) => t(practiceAreaLabel(p))).join(' · ')}
              </p>
            </div>
          ) : (
            <p className="text-small text-bronze-deep">{l.practiceAreas.map((p) => t(practiceAreaLabel(p))).join(' · ')}</p>
          )}
          <dl className="mt-3 space-y-1.5 text-small">
            <div className="flex gap-3"><dt className="w-24 shrink-0 text-muted">{t('Languages')}</dt><dd>{l.languages.map(languageLabel).join(', ')}</dd></div>
            <div className="flex gap-3"><dt className="w-24 shrink-0 text-muted">{t('Modes')}</dt><dd>{l.modes.map((m) => t(CONSULTATION_MODES.find((c) => c.id === m)?.label ?? m)).join(', ')}</dd></div>
          </dl>
          {l.reasons && l.reasons.length > 0 && (
            <div className="mt-3">
              <p className="text-caption text-muted">{t('Why this matched')}</p>
              <ul className="mt-1.5 flex flex-wrap gap-1.5">
                {l.reasons.map((r) => (
                  <li key={r.code + (r.value ?? '')} className="rounded-full border border-bronze/30 bg-bronze/[0.06] px-2.5 py-1 text-caption text-bronze-deep">{reasonText(t, r)}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-5 lg:flex-col lg:items-end lg:justify-start">
          <div className="lg:text-right">
            <p className="text-caption text-muted">{l.isLocalDemoImport ? 'Demo indicative fee' : t('Indicative fee')}</p>
            <p className="font-display text-h3 text-ink">₹{l.feeInr.toLocaleString('en-IN')}</p>
          </div>
          <div className="flex flex-col gap-2 lg:items-end">
            <p className={`text-small ${l.nextAvailableAt ? 'text-ink-soft' : 'text-muted'}`}>
              {l.nextAvailableAt
                ? l.isLocalDemoImport
                  ? `Demo availability: ${istDateTime(l.nextAvailableAt, locale)}`
                  : t('Next available: {when}', { when: istDateTime(l.nextAvailableAt, locale) })
                : t('No slots open')}
            </p>
            <Link href={href} className={buttonClass({ variant: 'secondary', size: 'md' })}>
              {t('View profile and book')}
            </Link>
          </div>
        </div>
      </div>
    </li>
  );
}
