'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { MessageSquareText, Plus, Search, Calendar, FolderClosed, FileText } from 'lucide-react';
import { api, USE_MOCKS, type AdvocateProfile, type ClientProfile } from '@/lib/api';
import { languageLabel } from '@/lib/language-options';
import { useEvents } from '@/lib/calendar/use-events';
import { eventStats, upcomingEvents } from '@/lib/calendar/stats';
import { formatLongDay, formatTime, eventStart, relativeDay, nowWall } from '@/lib/calendar/dates';
import { MiniMonth } from '@/components/calendar/MiniMonth';
import { UpcomingList } from '@/components/calendar/summary';
import { useLocale, useT } from '@/lib/i18n/locale';
import { MyCases } from './MyCases';
import { Notice } from '@/components/primitives/Notice';
import { Skeleton, SkeletonRows } from '@/components/primitives/Skeleton';
import { DashboardFrame } from './DashboardFrame';
import { PixelArtwork } from '@/components/decorative/PixelArtwork';

const isClient = (p: AdvocateProfile | ClientProfile | null): p is ClientProfile =>
  !!p && !('enrollmentNumber' in p);

const CAL = '/account/calendar';
const VAULT = '/account/documents';

export function ClientHome() {
  const t = useT();
  const { locale } = useLocale();
  const [profile, setProfile] = useState<ClientProfile | null | undefined>(undefined);
  const { events, error } = useEvents();

  useEffect(() => {
    api.getProfile().then((p) => setProfile(isClient(p) ? p : null)).catch(() => undefined);
  }, []);

  const now = nowWall();
  const stats = useMemo(() => (events ? eventStats(events) : null), [events]);
  const upcoming = useMemo(() => (events ? upcomingEvents(events) : []), [events]);
  const nextConsult = upcoming.find((e) => e.type === 'consultation');
  const firstName = profile?.name ? profile.name.split(' ')[0] : t('there');

  return (
    <DashboardFrame role="client">
      <div className="space-y-6">
        {/* =========================================================================
            TOP HERO GREETING CARD (Matching Mockup 3 structure)
            ========================================================================= */}
        <section
          aria-label={t('Workspace greeting')}
          className="rounded-[20px] border border-line bg-raised overflow-hidden shadow-paper"
        >
          <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] items-stretch">
            {/* Left Content */}
            <div className="p-6 sm:p-8 flex flex-col justify-center">
              <h1 className="font-display text-forest text-[clamp(28px,3.2vw,40px)] font-normal leading-tight">
                {profile === undefined ? (
                  <Skeleton className="inline-block h-9 w-60 align-middle" />
                ) : (
                  t('Welcome, {name}.', { name: firstName })
                )}
              </h1>
              <p className="mt-2 text-body text-ink-soft">
                {formatLongDay(now, locale)}
              </p>

              {/* Quick actions buttons */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href="/ask"
                  className="inline-flex items-center gap-2 rounded-control bg-forest px-4 py-2.5 text-small font-medium text-white hover:bg-forest-deep transition-colors shadow-xs"
                >
                  <MessageSquareText className="h-4 w-4" />
                  <span>{t('Ask a question')}</span>
                </Link>

                <Link
                  href="/discover"
                  className="inline-flex items-center gap-2 rounded-control border border-line-strong bg-raised px-4 py-2.5 text-small font-medium text-forest hover:border-forest/40 transition-colors shadow-xs"
                >
                  <Search className="h-4 w-4" />
                  <span>{t('Find an advocate')}</span>
                </Link>

                <Link
                  href={CAL}
                  className="inline-flex items-center gap-2 rounded-control border border-line-strong bg-raised px-4 py-2.5 text-small font-medium text-forest hover:border-forest/40 transition-colors shadow-xs"
                >
                  <Plus className="h-4 w-4" />
                  <span>{t('Add an appointment')}</span>
                </Link>
              </div>
            </div>

            {/* Right: Panoramic Mosaic Banner over transparent parchment */}
            <div className="relative w-full h-full min-h-[140px] lg:min-h-0 bg-transparent overflow-hidden">
              <PixelArtwork variant="banner" className="w-full h-full" />
            </div>
          </div>
        </section>

        {/* =========================================================================
            DIVIDED ATTENTION STATS ROW (Matching Mockup 3)
            ========================================================================= */}
        <section
          aria-label={t('At a glance')}
          className="rounded-[20px] border border-line bg-raised px-6 py-5 sm:px-8 sm:py-6 shadow-paper"
        >
          <div className="grid grid-cols-1 divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0 divide-line-soft">
            {/* Stat 1: Upcoming Consultations */}
            <div className="px-4 py-3 sm:py-0 sm:pl-0 sm:pr-8 flex items-baseline gap-3">
              <span className="font-display text-[44px] font-normal text-forest leading-none">
                {stats?.today ?? 0}
              </span>
              <span className="text-small text-ink-soft">
                {t('Consultations today')}
              </span>
            </div>

            {/* Stat 2: Next 7 days */}
            <div className="px-4 py-3 sm:py-0 sm:px-8 flex items-baseline gap-3">
              <span className="font-display text-[44px] font-normal text-forest leading-none">
                {stats?.next7 ?? 0}
              </span>
              <span className="text-small text-ink-soft">
                {t('Next 7 days')}
              </span>
            </div>

            {/* Stat 3: Due this week */}
            <div className="px-4 py-3 sm:py-0 sm:pl-8 flex items-baseline gap-3">
              <span className="font-display text-[44px] font-normal text-forest leading-none">
                {stats?.deadlines7 ?? 0}
              </span>
              <span className="text-small text-ink-soft">
                {t('Due this week')}
              </span>
            </div>
          </div>
        </section>

        {/* =========================================================================
            TWO-COLUMN MAIN GRID (Matching Mockup 3)
            ========================================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-6 items-start">
          {/* Left Column: My Cases & Details */}
          <div className="space-y-6">
            <MyCases />

            {/* Your details card */}
            <section
              aria-labelledby="det-h"
              className="rounded-[22px] border border-line bg-raised p-6 shadow-paper"
            >
              <h2 id="det-h" className="font-display text-forest text-h3 font-medium mb-4">
                {t('Your details')}
              </h2>
              {profile === undefined ? (
                <div className="space-y-3">
                  {[0, 1, 2].map((i) => (
                    <Skeleton key={i} className="h-5" />
                  ))}
                </div>
              ) : profile === null ? (
                <p className="text-small text-muted">{t('No client profile is stored on this device.')}</p>
              ) : (
                <dl className="space-y-3 text-small">
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">{t('Name')}</dt>
                    <dd className="font-medium text-ink">{profile.name}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">{t('Mobile')}</dt>
                    <dd className="font-mono text-caption text-ink">{profile.phone}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">{t('Language')}</dt>
                    <dd className="text-ink" lang={profile.language}>{languageLabel(profile.language)}</dd>
                  </div>
                </dl>
              )}
              {USE_MOCKS && (
                <p className="mt-5 border-t border-line-soft pt-4 text-caption text-muted">
                  {t('Demo mode: your details and calendar are stored in this browser only.')}
                </p>
              )}
            </section>
          </div>

          {/* Right Column: Next Consultation, Schedule & Document Vault */}
          <div className="space-y-6">
            {/* Next Consultation Card */}
            <section
              aria-label={t('Next consultation')}
              className="rounded-[22px] border border-line bg-raised p-6 shadow-paper"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-forest text-h3 font-medium">
                  {t('Next consultation')}
                </h2>
                <Link
                  href={CAL}
                  className="group inline-flex items-center gap-1 text-small font-medium text-forest hover:underline underline-offset-4"
                >
                  <span>{t('View calendar')}</span>
                  <span className="transition-transform duration-base group-hover:translate-x-1">&rarr;</span>
                </Link>
              </div>

              {events === null ? (
                <Skeleton className="h-12 w-full" />
              ) : nextConsult ? (
                <div>
                  <p className="font-display text-forest text-h3 leading-snug">
                    {nextConsult.sample ? t.opt(nextConsult.title) : nextConsult.title}
                  </p>
                  <p className="mt-1.5 text-small text-ink">
                    {relativeDay(eventStart(nextConsult), locale)?.label ??
                      formatLongDay(eventStart(nextConsult), locale)}
                    {!nextConsult.allDay && `, ${formatTime(eventStart(nextConsult), locale)}`}
                    {nextConsult.withName && (
                      <span className="text-muted">
                        {' '}
                        {t('with {name}', {
                          name: nextConsult.sample ? t.opt(nextConsult.withName) : nextConsult.withName,
                        })}
                      </span>
                    )}
                  </p>
                </div>
              ) : (
                <div className="py-4 text-center">
                  <p className="text-small text-muted">
                    {t('No consultation scheduled. Find an advocate, then add the date here.')}
                  </p>
                  <Link
                    href="/discover"
                    className="group mt-2 inline-flex items-center gap-1 text-caption text-forest font-medium hover:underline"
                  >
                    <span>{t('Find an advocate')}</span>
                    <span className="transition-transform duration-base group-hover:translate-x-1">&rarr;</span>
                  </Link>
                </div>
              )}
            </section>

            {/* Coming Up List */}
            <section
              aria-labelledby="up-h"
              className="rounded-[22px] border border-line bg-raised p-6 shadow-paper"
            >
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 id="up-h" className="font-display text-forest text-h3 font-medium">
                  {t('Coming up')}
                </h2>
                <Link
                  href={CAL}
                  className="group inline-flex items-center gap-1 text-small font-medium text-forest hover:underline underline-offset-4"
                >
                  <span>{t('Full calendar')}</span>
                  <span className="transition-transform duration-base group-hover:translate-x-1">&rarr;</span>
                </Link>
              </div>
              {error ? (
                <Notice tone="danger">{t('Your appointments could not be loaded.')}</Notice>
              ) : events === null ? (
                <SkeletonRows rows={3} label={t('Loading')} />
              ) : (
                <UpcomingList events={upcoming} calendarHref={CAL} limit={4} />
              )}
            </section>

            {/* Document Vault Callout Card (Matching Mockup 3) */}
            <section
              aria-label={t('Document vault callout')}
              className="rounded-[22px] border border-line bg-raised p-6 shadow-paper"
            >
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex-1">
                  <h3 className="font-display text-forest text-[22px] font-normal leading-tight">
                    {t('A place for every case file.')}
                  </h3>
                  <p className="mt-2 text-small text-ink-soft leading-relaxed">
                    {t('Organise pleadings, orders, agreements and notes — all in one secure vault.')}
                  </p>
                  <Link
                    href={VAULT}
                    className="group mt-4 inline-flex items-center gap-1.5 text-small font-medium text-brass-deep hover:text-forest transition-colors"
                  >
                    <span>{t('Open document vault')}</span>
                    <span className="transition-transform duration-base group-hover:translate-x-1">&rarr;</span>
                  </Link>
                </div>

                {/* Folder artwork graphic */}
                <div className="relative w-20 h-20 shrink-0 flex items-center justify-center" aria-hidden="true">
                  <svg className="w-16 h-16 text-forest" viewBox="0 0 64 64" fill="none">
                    <rect x="6" y="16" width="52" height="40" rx="6" fill="currentColor" />
                    <path d="M6 22C6 18.6863 8.68629 16 12 16H24L29 22H52C55.3137 22 58 24.6863 58 28V50C58 53.3137 55.3137 56 52 56H12C8.68629 56 6 53.3137 6 50V22Z" fill="#162D24" />
                    <rect x="14" y="10" width="36" height="24" rx="3" fill="#FFFDF8" stroke="#B49A70" strokeWidth="1.5" />
                    <line x1="20" y1="17" x2="36" y2="17" stroke="#B49A70" strokeWidth="1.5" strokeLinecap="round" />
                    <line x1="20" y1="22" x2="42" y2="22" stroke="#B49A70" strokeWidth="1.5" strokeLinecap="round" />
                    <path d="M12 36H52" stroke="#FFFDF8" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </DashboardFrame>
  );
}
