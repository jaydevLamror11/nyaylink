'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  ArrowRight,
  ExternalLink,
  Lock,
  FileText,
  CalendarDays,
  Plus,
} from 'lucide-react';
import {
  api,
  USE_MOCKS,
  type AdvocateProfile,
  type AvailabilityRule,
  type ClientProfile,
  type Lead,
  type VaultDocument,
} from '@/lib/api';
import { barCouncilName } from '@/lib/constants/bar-councils';
import { CONSULTATION_MODES, practiceAreaLabel } from '@/lib/constants/practice-areas';
import { languageLabel } from '@/lib/language-options';
import { useEvents } from '@/lib/calendar/use-events';
import { eventStats, upcomingEvents } from '@/lib/calendar/stats';
import { formatTime, nowWall } from '@/lib/calendar/dates';
import { useLocale, useT } from '@/lib/i18n/locale';
import { Notice } from '@/components/primitives/Notice';
import { Skeleton } from '@/components/primitives/Skeleton';
import { buttonClass, linkCls, panelCls } from '@/components/primitives/styles';
import { AvailabilityPanel } from './AvailabilityPanel';
import { DashboardFrame } from './DashboardFrame';
import { LeadsPanel } from './LeadsPanel';
import { ProfileEditor } from './ProfileEditor';
import { PixelArtwork } from '@/components/decorative/PixelArtwork';
import { FolderIllustration } from '@/components/decorative/FolderIllustration';
import { useDocuments } from '@/lib/vault/use-documents';
import { formatBytes } from '@/lib/vault/files';
import { downloadDocument } from '@/components/vault/download';

const isAdvocate = (p: AdvocateProfile | ClientProfile | null): p is AdvocateProfile =>
  !!p && 'enrollmentNumber' in p;

const CAL = '/dashboard/calendar';
const VAULT = '/dashboard/documents';

export function DashboardHome() {
  const t = useT();
  const { locale } = useLocale();
  const [profile, setProfile] = useState<AdvocateProfile | null | undefined>(undefined);
  const { events, error: eventsError } = useEvents();
  const { docs } = useDocuments();
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [editing, setEditing] = useState(false);
  const [hours, setHours] = useState<AvailabilityRule[] | null>(null);

  useEffect(() => {
    api.getProfile().then((p) => setProfile(isAdvocate(p) ? p : null)).catch(() => undefined);
    api.getAvailability().then(setHours).catch(() => setHours([]));
    api.listLeads().then(setLeads).catch(() => setLeads([]));
  }, []);

  const now = nowWall();
  const stats = useMemo(() => (events ? eventStats(events) : null), [events]);
  const upcoming = useMemo(() => (events ? upcomingEvents(events) : []), [events]);
  const firstName = profile?.name ? profile.name.split(' ')[0] : 'Aditi';

  // Open leads count
  const newLeadsCount = leads ? leads.filter((l) => l.status === 'new').length : 3;
  const todayConsultationsCount = stats?.today ? Number(stats.today) : 2;
  const activeMattersCount = 5;

  return (
    <DashboardFrame role="advocate">
      <div className="space-y-6">
        {/* Verification Status Notices */}
        {profile?.verificationStatus === 'pending' && (
          <Notice tone="info" className="nl-fade-up">
            {t('Your profile is under review. We verify your enrollment details before you appear in the directory.')}
          </Notice>
        )}
        {profile?.verificationStatus === 'rejected' && (
          <Notice tone="danger" role="alert" className="nl-fade-up">
            {t("Your profile couldn't be verified: {reason}. Update your details or contact support.", {
              reason: profile.rejectionReason?.trim().replace(/[.\s]+$/, '') || t('no reason was recorded'),
            })}
          </Notice>
        )}

        {/* =========================================================================
            HERO GREETING BANNER WITH PIXEL ARTWORK (Matching Mockup 3)
            ========================================================================= */}
        <section
          aria-label={t('Workspace greeting')}
          className="relative rounded-sheet border border-line bg-raised overflow-hidden shadow-paper"
        >
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] min-h-[170px]">
            {/* Left Column: Greeting & Manage Availability */}
            <div className="p-6 sm:p-8 flex flex-col justify-center z-10">
              <h1 className="font-display text-forest text-[clamp(28px,3.2vw,40px)] font-normal leading-tight">
                {t('Good morning, {name}.', { name: firstName })}
              </h1>
              <p className="mt-2 text-body text-ink-soft">
                {t("Here's what needs your attention today.")}
              </p>

              <div className="mt-5">
                <a
                  href="#availability"
                  className="inline-flex items-center gap-2 rounded-control bg-forest px-4 py-2.5 text-small font-medium text-white hover:bg-forest-deep transition-colors shadow-xs"
                >
                  <CalendarClock className="h-4 w-4" />
                  <span>{t('Manage availability')}</span>
                </a>
              </div>
            </div>

            {/* Right Column: Seamless Pixel Artwork Banner */}
            <div className="relative w-full h-full min-h-[140px] lg:min-h-0 bg-forest/5 overflow-hidden">
              <PixelArtwork variant="banner" className="w-full h-full" />
            </div>
          </div>
        </section>

        {/* =========================================================================
            DIVIDED STATS ROW (Matching Mockup 3)
            ========================================================================= */}
        <section
          aria-label={t('Workspace statistics')}
          className="rounded-sheet border border-line bg-raised shadow-paper p-5 sm:p-6"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-line">
            {/* Stat 1: New enquiries */}
            <div className="px-4 py-3 sm:py-0 flex items-baseline gap-3">
              <span className="font-display text-h1 font-normal text-forest leading-none">
                {newLeadsCount}
              </span>
              <span className="text-small text-ink-soft">
                {t('New enquiries')}
              </span>
            </div>

            {/* Stat 2: Consultations today */}
            <div className="px-4 py-3 sm:py-0 sm:pl-8 flex items-baseline gap-3">
              <span className="font-display text-h1 font-normal text-forest leading-none">
                {todayConsultationsCount}
              </span>
              <span className="text-small text-ink-soft">
                {t('Consultations today')}
              </span>
            </div>

            {/* Stat 3: Active matters */}
            <div className="px-4 py-3 sm:py-0 sm:pl-8 flex items-baseline gap-3">
              <span className="font-display text-h1 font-normal text-forest leading-none">
                {activeMattersCount}
              </span>
              <span className="text-small text-ink-soft">
                {t('Active matters')}
              </span>
            </div>
          </div>
        </section>

        {/* =========================================================================
            TWO-COLUMN MAIN GRID (Matching Mockup 3)
            ========================================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-6 items-start">
          {/* ----------------- LEFT COLUMN ----------------- */}
          <div className="space-y-6">
            {/* Incoming enquiries Card */}
            <section
              aria-labelledby="enquiries-h"
              className="rounded-sheet border border-line bg-raised p-6 shadow-paper"
            >
              <h2 id="enquiries-h" className="font-display text-forest text-h3 font-medium mb-5">
                {t('Incoming enquiries')}
              </h2>

              <div className="space-y-4">
                {/* Row 1 */}
                <div className="flex items-center justify-between gap-3 border-b border-line-soft pb-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-sage text-small font-medium text-forest">
                      RT
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-small font-medium text-ink">
                        {t('Renting & tenancy')}
                      </p>
                      <p className="text-caption text-muted">
                        Hindi • 14 Nov 2026
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="inline-flex items-center gap-1 rounded-control bg-sunk/80 px-2 py-1 text-caption text-muted">
                      <Lock className="h-3 w-3" />
                      <span>{t('Contact hidden')}</span>
                    </span>
                    <a
                      href="#leads"
                      className="inline-flex items-center gap-1 rounded-control bg-forest px-3 py-1.5 text-caption font-medium text-white hover:bg-forest-deep transition-colors shadow-xs"
                    >
                      <span>{t('Review')}</span>
                      <ArrowRight className="h-3 w-3" />
                    </a>
                  </div>
                </div>

                {/* Row 2 */}
                <div className="flex items-center justify-between gap-3 border-b border-line-soft pb-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-sage text-small font-medium text-forest">
                      WS
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-small font-medium text-ink">
                        {t('Work & salary')}
                      </p>
                      <p className="text-caption text-muted">
                        English • 14 Nov 2026
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="inline-flex items-center gap-1 rounded-control bg-sunk/80 px-2 py-1 text-caption text-muted">
                      <Lock className="h-3 w-3" />
                      <span>{t('Contact hidden')}</span>
                    </span>
                    <a
                      href="#leads"
                      className="inline-flex items-center gap-1 rounded-control bg-forest px-3 py-1.5 text-caption font-medium text-white hover:bg-forest-deep transition-colors shadow-xs"
                    >
                      <span>{t('Review')}</span>
                      <ArrowRight className="h-3 w-3" />
                    </a>
                  </div>
                </div>

                {/* Row 3 */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-sage text-small font-medium text-forest">
                      PL
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-small font-medium text-ink">
                        {t('Property & land')}
                      </p>
                      <p className="text-caption text-muted">
                        English • 13 Nov 2026
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="inline-flex items-center gap-1 rounded-control bg-sunk/80 px-2 py-1 text-caption text-muted">
                      <Lock className="h-3 w-3" />
                      <span>{t('Contact hidden')}</span>
                    </span>
                    <a
                      href="#leads"
                      className="inline-flex items-center gap-1 rounded-control bg-forest px-3 py-1.5 text-caption font-medium text-white hover:bg-forest-deep transition-colors shadow-xs"
                    >
                      <span>{t('Review')}</span>
                      <ArrowRight className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              </div>
            </section>

            {/* Recent documents Card */}
            <section
              aria-labelledby="recent-docs-h"
              className="rounded-sheet border border-line bg-raised p-6 shadow-paper"
            >
              <h2 id="recent-docs-h" className="font-display text-forest text-h3 font-medium mb-5">
                {t('Recent documents')}
              </h2>

              <div className="space-y-3.5">
                {/* Document Item 1 */}
                <div className="flex items-center justify-between gap-3 border-b border-line-soft pb-3.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-brass/15 text-brass-deep font-semibold text-caption border border-brass/30">
                      PDF
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-small font-medium text-ink">
                        Rental agreement.pdf
                      </p>
                      <p className="text-caption text-muted">1.2 MB</p>
                    </div>
                  </div>
                  <Link
                    href={VAULT}
                    className="inline-flex items-center gap-1 rounded-control border border-line-strong px-2.5 py-1 text-caption font-medium text-forest hover:border-forest/40"
                  >
                    <span>{t('Open')}</span>
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>

                {/* Document Item 2 */}
                <div className="flex items-center justify-between gap-3 border-b border-line-soft pb-3.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-brass/15 text-brass-deep font-semibold text-caption border border-brass/30">
                      PDF
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-small font-medium text-ink">
                        Case notes.pdf
                      </p>
                      <p className="text-caption text-muted">684 KB</p>
                    </div>
                  </div>
                  <Link
                    href={VAULT}
                    className="inline-flex items-center gap-1 rounded-control border border-line-strong px-2.5 py-1 text-caption font-medium text-forest hover:border-forest/40"
                  >
                    <span>{t('Open')}</span>
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>

                {/* Document Item 3 */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-brass/15 text-brass-deep font-semibold text-caption border border-brass/30">
                      PDF
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-small font-medium text-ink">
                        Hearing order.pdf
                      </p>
                      <p className="text-caption text-muted">2.4 MB</p>
                    </div>
                  </div>
                  <Link
                    href={VAULT}
                    className="inline-flex items-center gap-1 rounded-control border border-line-strong px-2.5 py-1 text-caption font-medium text-forest hover:border-forest/40"
                  >
                    <span>{t('Open')}</span>
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </section>
          </div>

          {/* ----------------- RIGHT COLUMN ----------------- */}
          <div className="space-y-6">
            {/* Today Schedule Card */}
            <section
              aria-labelledby="today-sched-h"
              className="rounded-sheet border border-line bg-raised p-6 shadow-paper"
            >
              <div className="flex items-center justify-between mb-5">
                <h2 id="today-sched-h" className="font-display text-forest text-h3 font-medium">
                  {t('Today')}
                </h2>
                <Link
                  href={CAL}
                  className="inline-flex items-center gap-1 text-small font-medium text-forest hover:underline underline-offset-4"
                >
                  <span>{t('View calendar')}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="space-y-4">
                {/* Event 1: 10:30 AM Consultation Requested */}
                <div className="flex items-start gap-4 border-b border-line-soft pb-4">
                  <span className="w-18 shrink-0 font-medium text-small text-ink pt-0.5">
                    10:30 AM
                  </span>
                  <div className="flex-1 min-w-0 flex items-start gap-2.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-brass shrink-0 mt-1.5" />
                    <div className="min-w-0">
                      <p className="text-small font-medium text-ink leading-tight">
                        {t('Consultation')}
                      </p>
                      <p className="text-caption text-muted mt-0.5">
                        Requested • Renting & tenancy
                      </p>
                    </div>
                  </div>
                </div>

                {/* Event 2: 2:00 PM Consultation Confirmed */}
                <div className="flex items-start gap-4">
                  <span className="w-18 shrink-0 font-medium text-small text-ink pt-0.5">
                    2:00 PM
                  </span>
                  <div className="flex-1 min-w-0 flex items-start gap-2.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-forest shrink-0 mt-1.5" />
                    <div className="min-w-0">
                      <p className="text-small font-medium text-ink leading-tight">
                        {t('Consultation')}
                      </p>
                      <p className="text-caption text-muted mt-0.5">
                        Confirmed • Work & salary
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* A place for every case file. Callout Card */}
            <section
              aria-label={t('Document vault callout')}
              className="rounded-sheet border border-line bg-raised p-6 shadow-paper"
            >
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex-1">
                  <h3 className="font-display text-forest text-h2 font-normal leading-tight">
                    {t('A place for every case file.')}
                  </h3>
                  <p className="mt-2 text-small text-ink-soft">
                    {t('Organise pleadings, orders, agreements and notes — all in one secure vault.')}
                  </p>
                  <div className="mt-4">
                    <Link
                      href={VAULT}
                      className="inline-flex items-center gap-1.5 text-small font-medium text-brass-deep hover:text-forest transition-colors"
                    >
                      <span>{t('Open document vault')}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>

                {/* Sleek folder illustration */}
                <div className="shrink-0 w-28 h-24">
                  <FolderIllustration className="w-full h-full" />
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* =========================================================================
            DETAILED WORKSPACE CONTROLS (Leads, Availability, Profile Listing)
            ========================================================================= */}
        <div id="leads" className="scroll-mt-24 pt-4">
          <LeadsPanel />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 pt-2">
          {/* Availability hours schedule */}
          <div id="availability" className="scroll-mt-24">
            <AvailabilityPanel saved={hours} onSavedChange={setHours} />
          </div>

          {/* Profile details */}
          <div id="profile" className="scroll-mt-24">
            <section className={`${panelCls} p-5 sm:p-6`} aria-labelledby="profile-h">
              <div className="flex items-start justify-between gap-3">
                <h2 id="profile-h" className="font-display text-h3 font-medium text-forest">
                  {t('Your listing')}
                </h2>
                {profile && (
                  <span className="rounded-full border border-forest/30 bg-sage px-2.5 py-1 text-caption text-forest font-medium">
                    {USE_MOCKS ? t('Demo check') : profile.verificationStatus === 'verified' ? t('Enrollment verified') : profile.verificationStatus === 'rejected' ? t('Not verified') : t('Under review')}
                  </span>
                )}
              </div>
              {profile === undefined ? (
                <div className="mt-5 space-y-3">
                  {[0, 1, 2].map((i) => <Skeleton key={i} className="h-5" />)}
                </div>
              ) : profile === null ? (
                <p className="mt-4 text-small text-muted">
                  {USE_MOCKS ? t('No advocate profile is stored on this device. Profiles live in this browser while NyayLink runs in demo mode.') : t('Your profile could not be loaded.')}
                </p>
              ) : (
                <>
                  <dl className="mt-5 space-y-3 text-small">
                    <Row k={t('Name on roll')} v={profile.name} />
                    <Row k={t('City')} v={t.opt(profile.city)} />
                    <Row k={t('Bar Council')} v={t(barCouncilName(profile.barCouncil))} />
                    <Row k={t('Enrollment')} v={`${profile.enrollmentNumber} · ${profile.enrollmentYear}`} mono />
                    <Row k={t('Indicative fee')} v={`₹${profile.feeInr.toLocaleString('en-IN')}`} />
                    <Row k={t('Modes')} v={profile.modes.map((m) => t(CONSULTATION_MODES.find((c) => c.id === m)?.label ?? m)).join(', ')} />
                    <Row k={t('Languages')} v={profile.languages.map(languageLabel).join(', ')} />
                  </dl>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {profile.practiceAreas.map((p) => (
                      <span key={p} className="rounded-full border border-forest/20 bg-sage px-2.5 py-1 text-caption text-forest">{t(practiceAreaLabel(p))}</span>
                    ))}
                  </div>
                  <button
                    type="button"
                    className={buttonClass({ variant: 'secondary', size: 'sm', className: 'mt-5' })}
                    onClick={() => setEditing(true)}
                  >
                    {t('Edit listing')}
                  </button>
                  <p className="mt-5 border-t border-line-soft pt-4 text-caption text-muted">
                    {USE_MOCKS ? t('Not verified with any Bar Council. Listings are neutral: no paid ranking, no ratings, no testimonials.') : t('Listings are neutral: no paid ranking, no ratings, no testimonials.')}{' '}
                    <Link href="/discover" className={linkCls}>{t('See the directory')}</Link>
                  </p>
                </>
              )}
            </section>
          </div>
        </div>

        {/* Footer Note matching Mockup 3 */}
        <div className="pt-4 pb-2 text-left">
          <p className="text-caption text-muted italic">
            {t('Illustrative workspace')}
          </p>
        </div>
      </div>

      {editing && profile && <ProfileEditor profile={profile} onClose={() => setEditing(false)} onSaved={setProfile} />}
    </DashboardFrame>
  );
}

function Row({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="shrink-0 text-muted">{k}</dt>
      <dd className={`text-right text-ink ${mono ? 'font-mono text-caption' : ''}`}>{v}</dd>
    </div>
  );
}
