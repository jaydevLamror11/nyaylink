'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { PITCH_LAWYER, isPitchSession } from '@/lib/api/pitch-demo';
import { useSession } from '@/lib/auth/use-session';
import { ShieldCheck } from 'lucide-react';
import { api, ApiError, USE_MOCKS, type Lawyer } from '@/lib/api';
import { barCouncilName } from '@/lib/constants/bar-councils';
import { CONSULTATION_MODES, practiceAreaLabel } from '@/lib/constants/practice-areas';
import { languageLabel } from '@/lib/language-options';
import { useT } from '@/lib/i18n/locale';
import { Navbar } from '@/components/Navbar';
import { NotFoundView } from '@/components/NotFoundView';
import { SiteFooter } from '@/components/SiteFooter';
import { Notice } from '@/components/primitives/Notice';
import { Skeleton } from '@/components/primitives/Skeleton';
import { panelCls } from '@/components/primitives/styles';
import { AdvocateMonogram } from './AdvocateMonogram';
import { BookingPanel } from './BookingPanel';

type State = { kind: 'loading' } | { kind: 'missing' } | { kind: 'error' } | { kind: 'ready'; lawyer: Lawyer };

/** A factual advocate profile with the booking panel beside it. */
export function LawyerProfileView({ slug, initial }: { slug: string; initial?: Lawyer }) {
  const t = useT();
  const [state, setState] = useState<State>(initial ? { kind: 'ready', lawyer: initial } : { kind: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // The server already looked this advocate up (and answered 404 if there was none).
    if (initial && attempt === 0) return;
    let alive = true;
    setState({ kind: 'loading' });
    api
      .getLawyer(slug)
      .then((lawyer) => alive && setState(lawyer.verificationStatus === 'verified' || lawyer.isLocalDemoImport ? { kind: 'ready', lawyer } : { kind: 'missing' }))
      .catch((err) => alive && setState(err instanceof ApiError && err.code === 'not_found' ? { kind: 'missing' } : { kind: 'error' }));
    return () => {
      alive = false;
    };
  }, [slug, attempt, initial]);

  if (state.kind === 'missing') return <NotFoundView />;

  return (
    <div className="flex min-h-[100dvh] flex-col bg-paper text-ink">
      <Navbar />
      <main id="main-content" className="mx-auto w-full max-w-page flex-1 px-5 py-10 sm:px-8 sm:py-14">
        <p className="mb-6 text-small">
          <Link href="/discover" className="text-muted underline-offset-4 hover:text-ink hover:underline">
            &larr; {t('All advocates')}
          </Link>
        </p>
        {state.kind === 'loading' ? (
          <div role="status" aria-label={t('Loading')} className="grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <Skeleton className="h-96 rounded-panel" />
            <Skeleton className="h-96 rounded-panel" />
          </div>
        ) : state.kind === 'error' ? (
          <Notice tone="danger" title={t('This profile could not be loaded.')}>
            <button type="button" onClick={() => setAttempt((n) => n + 1)} className="mt-2 underline underline-offset-4">
              {t('Try again')}
            </button>
          </Notice>
        ) : (
          <Profile lawyer={state.lawyer} />
        )}
      </main>
      <SiteFooter />
    </div>
  );
}

function Profile({ lawyer: l }: { lawyer: Lawyer }) {
  const t = useT();
  const session = useSession({ showPublicOnError: true });
  const demo = l.id === PITCH_LAWYER.id;
  const sampleContact = USE_MOCKS ? sampleChamberDetails(l.id) : null;
  const canRequest = !isPitchSession(session) || (demo && session?.role === 'client');
  const years = l.yearsExperience ?? (l.enrollmentYear > 0 ? Math.max(0, new Date().getFullYear() - l.enrollmentYear) : 0);
  const modes = l.modes.map((m) => t(CONSULTATION_MODES.find((c) => c.id === m)?.label ?? m)).join(', ');
  const displayName = l.name ? t.opt(l.name) : 'Name unavailable';

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <article className="min-w-0 space-y-8">
        <header className="flex items-start gap-5">
          <AdvocateMonogram name={l.name} photoUrl={l.photoUrl} />
          <div className="min-w-0">
            <h1 className="font-display text-h1 font-medium">{displayName}</h1>
            {demo ? (
              <p className="mt-2 text-caption text-muted">Fictional demo profile</p>
            ) : !l.isLocalDemoImport && l.verificationStatus === 'verified' ? (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-success/40 bg-success/[0.07] px-3 py-1 text-caption text-ink-soft">
                <ShieldCheck className="h-4 w-4 text-success" aria-hidden />
                {t('Enrollment verified')}
              </p>
            ) : null}
            <p className="mt-3 text-small text-muted">
              {t.opt(l.city)}
              {l.state ? `, ${t.opt(l.state)}` : ''}
            </p>
          </div>
        </header>

        <section aria-label={t('Practice areas')}>
          {l.isLocalDemoImport && (
            <h2 className="mb-2 text-caption uppercase tracking-wider text-muted">{t('Practice areas')}</h2>
          )}
          <div className="flex flex-wrap gap-1.5">
            {l.isLocalDemoImport && l.demoTopics && l.demoTopics.length > 0
              ? l.demoTopics.map((topic) => (
                  <span key={topic} className="rounded-full border border-bronze/30 px-3 py-1 text-small text-bronze-deep">
                    {topic}
                  </span>
                ))
              : l.practiceAreas.map((p) => (
                  <span key={p} className="rounded-full border border-bronze/30 px-3 py-1 text-small text-bronze-deep">
                    {t(practiceAreaLabel(p))}
                  </span>
                ))}
          </div>
          {l.isLocalDemoImport && (
            <p className="mt-2 text-caption text-muted">
              Directory categories: {l.practiceAreas.map((p) => t(practiceAreaLabel(p))).join(' · ')}
            </p>
          )}
        </section>

        <section className={`${panelCls} p-5 sm:p-6`} aria-labelledby="facts-h">
          <h2 id="facts-h" className="font-display text-h3 font-medium">{t('Details')}</h2>
          <dl className="mt-4 space-y-3 text-small">
            {l.enrollmentNumber && <Row k={t('Enrollment no.')} mono>{l.enrollmentNumber}</Row>}
            {!demo && !l.isLocalDemoImport && <Row k={t('Bar Council')}>{t(barCouncilName(l.barCouncil))}</Row>}
            {l.state && <Row k={t('State of practice')}>{t.opt(l.state)}</Row>}
            {l.enrollmentYear > 0 && (
              <Row k={t('Experience')}>
                {years < 1
                  ? t('Enrolled {year}', { year: l.enrollmentYear })
                  : years === 1
                    ? t('1 year (enrolled {year})', { year: l.enrollmentYear })
                    : t('{n} years (enrolled {year})', { n: years, year: l.enrollmentYear })}
              </Row>
            )}
            <Row k={t('City')}>{t.opt(l.city)}</Row>
            {l.courts && l.courts.length > 0 && <Row k={t('Courts')}>{l.courts.join(', ')}</Row>}
            <Row k={t('Languages')}>{l.languages.map(languageLabel).join(', ')}</Row>
            <Row k={t('Consultation modes')}>{modes}</Row>
            {l.education && <Row k={t('Education')}>{l.education}</Row>}
          </dl>
        </section>

        {sampleContact && (
          <section className={panelCls + ' p-5 sm:p-6'} aria-labelledby="sample-contact-h">
            <h2 id="sample-contact-h" className="font-display text-h3 font-medium">Sample contact details</h2>
            <p className="mt-1 text-caption text-muted">Fictional details for this listing.</p>
            <dl className="mt-4 space-y-3 text-small">
              <Row k="Contact no." mono>{sampleContact.phone}</Row>
              <Row k="Address">{sampleContact.address}</Row>
              <Row k="Chamber">{sampleContact.chamber}</Row>
              <Row k="Block">{sampleContact.block}</Row>
            </dl>
          </section>
        )}

        {l.bio && (
          <section aria-labelledby="about-h">
            <h2 id="about-h" className="font-display text-h3 font-medium">{t('About')}</h2>
            <p className="mt-3 max-w-prose whitespace-pre-line text-body text-ink-soft">{l.bio}</p>
          </section>
        )}

        <p className="border-t border-line pt-5 text-caption text-muted">
          {t('General information, not legal advice. NyayLink verifies enrollment details only and does not rate or rank advocates by payment.')}
        </p>
      </article>

      <aside className="min-w-0 space-y-5 lg:sticky lg:top-24">
        {l.isLocalDemoImport && (
          <Notice tone="info">
            This listing is unverified. Practice areas, fees, and availability are illustrative. Bookings are simulated and no advocate is contacted.
          </Notice>
        )}
        <div className="rounded-panel border border-bronze/40 bg-bronze/[0.06] p-5">
          <p className="text-caption text-muted">{t('Indicative fee')}</p>
          <p className="font-display text-h2 text-ink">₹{l.feeInr.toLocaleString('en-IN')}</p>
          {!l.isLocalDemoImport && (
            <p className="mt-1 text-small text-muted">
              {t('The final fee is agreed with the advocate.')}
              {l.feeNotes ? ` ${l.feeNotes}` : ''}
            </p>
          )}
        </div>
        {!canRequest ? (
          <Notice tone="info">Use the demo client account to request a consultation with the demo lawyer.</Notice>
        ) : l.nextAvailableAt ? (
          <BookingPanel lawyer={l} />
        ) : (
          <section aria-labelledby="book-h" className={`${panelCls} p-5 sm:p-6`}>
            <h2 id="book-h" className="font-display text-h3 font-medium">{t('Request a consultation')}</h2>
            <p className="mt-3 text-small text-muted">{t("This advocate hasn't opened consultation slots yet.")}</p>
          </section>
        )}
      </aside>
    </div>
  );
}

/** Stable example values keep the same profile consistent across reloads. */
function sampleChamberDetails(lawyerId: string) {
  let seed = 2166136261;
  for (const character of lawyerId) {
    seed = Math.imul(seed ^ character.charCodeAt(0), 16777619);
  }
  const hash = seed >>> 0;
  return {
    phone: '••••••' + String(hash % 10000).padStart(4, '0'),
    address: String(100 + ((hash >>> 12) % 900)) + ', Example Chambers, Sample Court Road',
    chamber: String(101 + ((hash >>> 4) % 399)),
    block: 'ABCDEFGH'[(hash >>> 24) % 8],
  };
}

function Row({ k, children, mono }: { k: string; children: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-6">
      <dt className="shrink-0 text-muted">{k}</dt>
      <dd className={`text-right text-ink ${mono ? 'font-mono text-caption' : ''}`}>{children}</dd>
    </div>
  );
}
