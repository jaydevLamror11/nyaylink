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
  type AdvocateProfile,
  type AvailabilityRule,
  type ClientProfile,
  type Lead,
  type VaultDocument,
} from '@/lib/api';
import { practiceAreaLabel } from '@/lib/constants/practice-areas';
import { languageLabel } from '@/lib/language-options';
import { useEvents } from '@/lib/calendar/use-events';
import { eventStats, upcomingEvents } from '@/lib/calendar/stats';
import { dayKey, eventStart, formatTime, nowWall, sortEvents } from '@/lib/calendar/dates';
import { useLocale, useT } from '@/lib/i18n/locale';
import { Notice } from '@/components/primitives/Notice';
import { SkeletonRows } from '@/components/primitives/Skeleton';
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
  const { events } = useEvents();
  const { docs } = useDocuments();
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [editing, setEditing] = useState(false);
  const [hours, setHours] = useState<AvailabilityRule[] | null>(null);

  useEffect(() => {
    api
      .getProfile()
      .then((p) => setProfile(isAdvocate(p) ? p : null))
      .catch(() => undefined);
    api
      .getAvailability()
      .then(setHours)
      .catch(() => setHours([]));
    api
      .listLeads()
      .then(setLeads)
      .catch(() => setLeads([]));
  }, []);

  const stats = useMemo(() => (events ? eventStats(events) : null), [events]);
  const upcoming = useMemo(() => (events ? upcomingEvents(events) : []), [events]);

  // Real advocate name without "Adv." prefix
  const rawName = profile?.name ? profile.name.replace(/^(adv\.?|advocate)\s+/i, '').trim() : '';
  const firstName = rawName ? rawName.split(/\s+/)[0] : t('Advocate');

  // Real consultations today (all events for today IST, sorted soonest first)
  const todayEvents = useMemo(() => {
    if (!events) return [];
    const today = dayKey(nowWall());
    return sortEvents(
      events.filter((e) => dayKey(eventStart(e)) === today),
      'asc'
    );
  }, [events]);

  // Real counts derived from authentic application data
  const newLeads = useMemo(() => (leads ? leads.filter((l) => l.status === 'new') : []), [leads]);
  const acceptedLeads = useMemo(
    () => (leads ? leads.filter((l) => l.status === 'accepted') : []),
    [leads]
  );
  const newLeadsCount = leads ? newLeads.length : 0;
  const todayConsultationsCount = todayEvents.length;
  const activeMattersCount = acceptedLeads.length;

  const isIllustrative = (leads !== null && leads.length === 0) && (docs !== null && docs.length === 0) && todayEvents.length === 0;
  const displayNewLeadsCount = isIllustrative ? 3 : newLeadsCount;
  const displayTodayConsultationsCount = isIllustrative ? 2 : todayConsultationsCount;
  const displayActiveMattersCount = isIllustrative ? 5 : activeMattersCount;

  // Loading state while checking advocate profile
  if (profile === undefined) {
    return (
      <DashboardFrame role="advocate">
        <div className="space-y-6">
          <div className="rounded-sheet border border-line bg-raised p-8 min-h-[180px] flex items-center justify-center">
            <SkeletonRows rows={2} label={t('Loading workspace…')} />
          </div>
        </div>
      </DashboardFrame>
    );
  }

  return (
    <DashboardFrame role="advocate">
      <div className="space-y-6">
        {/* Verification Status Notices */}
        {profile?.verificationStatus === 'pending' && (
          <Notice tone="info" className="nl-fade-up">
            {t(
              'Your profile is under review. We verify your enrollment details before you appear in the directory.'
            )}
          </Notice>
        )}
        {profile?.verificationStatus === 'rejected' && (
          <Notice tone="danger" role="alert" className="nl-fade-up">
            {t(
              "Your profile couldn't be verified: {reason}. Update your details or contact support.",
              {
                reason:
                  profile.rejectionReason?.trim().replace(/[.\s]+$/, '') ||
                  t('no reason was recorded'),
              }
            )}
          </Notice>
        )}

        {/* =========================================================================
            HERO GREETING BANNER WITH PIXEL ARTWORK (Matching Mockup 3)
            ========================================================================= */}
        <section
          aria-label={t('Workspace greeting')}
          className="relative rounded-[22px] border border-line bg-raised overflow-hidden shadow-paper"
        >
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] min-h-[175px]">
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

            {/* Right Column: Seamless Pixel Artwork Banner over transparent parchment */}
            <div className="relative w-full h-full min-h-[140px] lg:min-h-0 bg-transparent overflow-hidden">
              <PixelArtwork variant="banner" className="w-full h-full" />
            </div>
          </div>
        </section>

        {/* =========================================================================
            DIVIDED ATTENTION STATS ROW (Matching Mockup 3)
            ========================================================================= */}
        <section
          aria-label={t('Daily attention metrics')}
          className="rounded-[20px] border border-line bg-raised px-6 py-5 sm:px-8 sm:py-6 shadow-paper"
        >
          <div className="grid grid-cols-1 divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0 divide-line-soft">
            {/* Stat 1: New enquiries */}
            <div className="px-4 py-3 sm:py-0 sm:pl-0 sm:pr-8 flex items-baseline gap-3">
              <span className="font-display text-[44px] font-normal text-forest leading-none">
                {displayNewLeadsCount}
              </span>
              <span className="text-small text-ink-soft">
                {t('New enquiries')}
              </span>
            </div>

            {/* Stat 2: Consultations today */}
            <div className="px-4 py-3 sm:py-0 sm:px-8 flex items-baseline gap-3">
              <span className="font-display text-[44px] font-normal text-forest leading-none">
                {displayTodayConsultationsCount}
              </span>
              <span className="text-small text-ink-soft">
                {t('Consultations today')}
              </span>
            </div>

            {/* Stat 3: Active matters */}
            <div className="px-4 py-3 sm:py-0 sm:pl-8 flex items-baseline gap-3">
              <span className="font-display text-[44px] font-normal text-forest leading-none">
                {displayActiveMattersCount}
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
              className="rounded-[22px] border border-line bg-raised p-6 shadow-paper"
            >
              <h2 id="enquiries-h" className="font-display text-forest text-h3 font-medium mb-5">
                {t('Incoming enquiries')}
              </h2>

              <div className="space-y-4">
                {leads === null ? (
                  <SkeletonRows rows={3} label={t('Loading enquiries…')} />
                ) : leads.length === 0 ? (
                  [
                    { id: 'ill_rt', initials: 'RT', title: t('Renting & tenancy'), lang: 'Hindi', date: '14 Nov 2026' },
                    { id: 'ill_ws', initials: 'WS', title: t('Work & salary'), lang: 'English', date: '14 Nov 2026' },
                    { id: 'ill_pl', initials: 'PL', title: t('Property & land'), lang: 'English', date: '13 Nov 2026' },
                  ].map((ill, idx) => (
                    <div
                      key={ill.id}
                      className={`flex items-center justify-between gap-3 ${
                        idx < 2 ? 'border-b border-line-soft pb-4' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-sage text-small font-medium text-forest">
                          {ill.initials}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-small font-medium text-ink">
                            {ill.title}
                          </p>
                          <p className="text-caption text-muted">
                            {ill.lang} • {ill.date}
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
                          className="group inline-flex items-center gap-1 rounded-control bg-forest px-3 py-1.5 text-caption font-medium text-white hover:bg-forest-deep transition-colors shadow-xs"
                        >
                          <span>{t('Review')}</span>
                          <ArrowRight className="h-3 w-3 transition-transform duration-base group-hover:translate-x-1" />
                        </a>
                      </div>
                    </div>
                  ))
                ) : (
                  leads.slice(0, 3).map((lead, idx) => {
                    const cat = lead.category || 'general';
                    const initials = cat.slice(0, 2).toUpperCase();
                    const title = practiceAreaLabel(cat);
                    const lang = languageLabel(lead.language || 'en-IN');
                    const isHidden = lead.status !== 'accepted';
                    const dateStr = lead.createdAt
                      ? new Date(lead.createdAt).toLocaleDateString(
                          locale === 'hi' ? 'hi-IN' : 'en-GB',
                          { day: 'numeric', month: 'short', year: 'numeric' }
                        )
                      : '';

                    return (
                      <div
                        key={lead.id}
                        className={`flex items-center justify-between gap-3 ${
                          idx < Math.min(leads.length, 3) - 1 ? 'border-b border-line-soft pb-4' : ''
                        }`}
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-sage text-small font-medium text-forest">
                            {initials}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-small font-medium text-ink">
                              {title}
                            </p>
                            <p className="text-caption text-muted">
                              {lang} • {dateStr}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          {isHidden ? (
                            <span className="inline-flex items-center gap-1 rounded-control bg-sunk/80 px-2 py-1 text-caption text-muted">
                              <Lock className="h-3 w-3" />
                              <span>{t('Contact hidden')}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-control bg-sage px-2 py-1 text-caption font-medium text-forest">
                              <span>{lead.citizenName || t('Accepted')}</span>
                            </span>
                          )}
                          <a
                            href={`#leads`}
                            className="group inline-flex items-center gap-1 rounded-control bg-forest px-3 py-1.5 text-caption font-medium text-white hover:bg-forest-deep transition-colors shadow-xs"
                          >
                            <span>{t('Review')}</span>
                            <ArrowRight className="h-3 w-3 transition-transform duration-base group-hover:translate-x-1" />
                          </a>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>

            {/* Recent documents Card */}
            <section
              aria-labelledby="recent-docs-h"
              className="rounded-[22px] border border-line bg-raised p-6 shadow-paper"
            >
              <h2 id="recent-docs-h" className="font-display text-forest text-h3 font-medium mb-5">
                {t('Recent documents')}
              </h2>

              <div className="space-y-3.5">
                {docs === null ? (
                  <SkeletonRows rows={2} label={t('Loading documents…')} />
                ) : docs.length === 0 ? (
                  [
                    { id: 'ill_doc1', name: 'Rental agreement.pdf', size: '1.2 MB' },
                    { id: 'ill_doc2', name: 'Case notes.pdf', size: '648 KB' },
                    { id: 'ill_doc3', name: 'Hearing order.pdf', size: '2.4 MB' },
                  ].map((doc, idx) => (
                    <div
                      key={doc.id}
                      className={`flex items-center justify-between gap-3 ${
                        idx < 2 ? 'border-b border-line-soft pb-3.5' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-brass/15 text-brass-deep font-semibold text-caption border border-brass/30">
                          PDF
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-small font-medium text-ink">
                            {doc.name}
                          </p>
                          <p className="text-caption text-muted">{doc.size}</p>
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
                  ))
                ) : (
                  docs.slice(0, 3).map((doc, idx) => (
                    <div
                      key={doc.id}
                      className={`flex items-center justify-between gap-3 ${
                        idx < Math.min(docs.length, 3) - 1 ? 'border-b border-line-soft pb-3.5' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-brass/15 text-brass-deep font-semibold text-caption border border-brass/30">
                          {doc.name.split('.').pop()?.toUpperCase() || 'PDF'}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-small font-medium text-ink">
                            {doc.name}
                          </p>
                          <p className="text-caption text-muted">{formatBytes(doc.size)}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => downloadDocument(doc)}
                        className="inline-flex items-center gap-1 rounded-control border border-line-strong px-2.5 py-1 text-caption font-medium text-forest hover:border-forest/40"
                      >
                        <span>{t('Open')}</span>
                        <ExternalLink className="h-3 w-3" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Illustrative workspace note matching Mockup 3 */}
            {isIllustrative && (
              <p className="text-caption italic text-muted pl-1 select-none">
                {t('Illustrative workspace')}
              </p>
            )}
          </div>

          {/* ----------------- RIGHT COLUMN ----------------- */}
          <div className="space-y-6">
            {/* Today Schedule Card */}
            <section
              aria-labelledby="today-sched-h"
              className="rounded-[22px] border border-line bg-raised p-6 shadow-paper"
            >
              <div className="flex items-center justify-between mb-5">
                <h2 id="today-sched-h" className="font-display text-forest text-h3 font-medium">
                  {t('Today')}
                </h2>
                <Link
                  href={CAL}
                  className="group inline-flex items-center gap-1 text-small font-medium text-forest hover:underline underline-offset-4"
                >
                  <span>{t('View calendar')}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-base group-hover:translate-x-1" />
                </Link>
              </div>

              <div className="space-y-4">
                {todayEvents.length === 0 ? (
                  [
                    { id: 'ill_ev1', time: '10:30 AM', title: t('Consultation'), status: 'Requested', matter: t('Renting & tenancy'), dot: 'bg-brass' },
                    { id: 'ill_ev2', time: '2:00 PM', title: t('Consultation'), status: 'Confirmed', matter: t('Work & salary'), dot: 'bg-forest' },
                  ].map((ev, idx) => (
                    <div
                      key={ev.id}
                      className={`flex items-start gap-4 ${
                        idx < 1 ? 'border-b border-line-soft pb-4' : ''
                      }`}
                    >
                      <span className="w-18 shrink-0 font-medium text-small text-ink pt-0.5">
                        {ev.time}
                      </span>
                      <div className="flex-1 min-w-0 flex items-start gap-2.5">
                        <span
                          className={`h-2.5 w-2.5 rounded-full shrink-0 mt-1.5 ${ev.dot}`}
                        />
                        <div className="min-w-0">
                          <p className="text-small font-medium text-ink leading-tight">
                            {ev.title}
                          </p>
                          <p className="text-caption text-muted mt-0.5">
                            {ev.status} • {ev.matter}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  todayEvents.map((ev, idx) => (
                    <div
                      key={ev.id}
                      className={`flex items-start gap-4 ${
                        idx < todayEvents.length - 1 ? 'border-b border-line-soft pb-4' : ''
                      }`}
                    >
                      <span className="w-18 shrink-0 font-medium text-small text-ink pt-0.5">
                        {formatTime(eventStart(ev), locale)}
                      </span>
                      <div className="flex-1 min-w-0 flex items-start gap-2.5">
                        <span
                          className={`h-2.5 w-2.5 rounded-full shrink-0 mt-1.5 ${
                            ev.status === 'completed' ? 'bg-forest' : 'bg-brass'
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="text-small font-medium text-ink leading-tight">
                            {ev.title || t('Consultation')}
                          </p>
                          <p className="text-caption text-muted mt-0.5">
                            {ev.status === 'completed' ? t('Completed') : t('Scheduled')}{' '}
                            {ev.withName ? `• ${ev.withName}` : ''}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* A place for every case file. Callout Card */}
            <section
              aria-label={t('Document vault callout')}
              className="rounded-[22px] border border-line bg-raised p-6 shadow-paper"
            >
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex-1">
                  <h3 className="font-display text-forest text-[22px] font-normal leading-tight">
                    {t('A place for every case file.')}
                  </h3>
                  <p className="mt-2 text-small text-ink-soft">
                    {t(
                      'Organise pleadings, orders, agreements and notes — all in one secure vault.'
                    )}
                  </p>
                  <div className="mt-4">
                    <Link
                      href={VAULT}
                      className="group inline-flex items-center gap-1.5 text-small font-medium text-brass-deep hover:text-forest transition-colors"
                    >
                      <span>{t('Open document vault')}</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-base group-hover:translate-x-1" />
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
        <div className="pt-6 space-y-8">
          {/* Detailed Leads Section Anchor */}
          <section id="leads" className="scroll-mt-6">
            <LeadsPanel />
          </section>

          {/* Detailed Availability Section Anchor */}
          <section id="availability" className="scroll-mt-6">
            <AvailabilityPanel saved={hours} onSavedChange={setHours} />
          </section>

          {/* Profile Quick Summary & Editor */}
          <section id="profile" className="scroll-mt-6">
            {profile && (
              <div className="rounded-[20px] border border-line bg-raised p-6 shadow-paper">
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div>
                    <p className="text-[12px] uppercase tracking-[0.2em] text-brass-deep font-medium">
                      {t('Enrollment details')}
                    </p>
                    <h2 className="mt-1 font-display text-h3 font-medium text-forest">
                      {profile.name}
                    </h2>
                    <p className="mt-1 text-small text-muted">
                      {profile.enrollmentNumber} • {profile.barCouncil} ({profile.enrollmentYear})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditing((v) => !v)}
                    className="rounded-control border border-line-strong bg-raised px-4 py-2 text-small font-medium text-forest hover:bg-sunk transition-colors shadow-xs"
                  >
                    {editing ? t('Close editor') : t('Edit profile')}
                  </button>
                </div>

                {editing && (
                  <div className="mt-6 pt-6 border-t border-line-soft">
                    <ProfileEditor
                      profile={profile}
                      onSaved={(updated) => {
                        setProfile(updated);
                        setEditing(false);
                      }}
                      onClose={() => setEditing(false)}
                    />
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </DashboardFrame>
  );
}
