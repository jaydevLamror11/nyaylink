'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { MessageSquareText, Plus, Search } from 'lucide-react';
import { api, USE_REAL_AUTH, type AdvocateProfile, type ClientProfile } from '@/lib/api';
import { languageLabel } from '@/lib/language-options';
import { useEvents } from '@/lib/calendar/use-events';
import { eventStats, upcomingEvents } from '@/lib/calendar/stats';
import { formatLongDay, formatTime, eventStart, relativeDay, nowWall } from '@/lib/calendar/dates';
import { MiniMonth } from '@/components/calendar/MiniMonth';
import { StatStrip, UpcomingList } from '@/components/calendar/summary';
import { useLocale, useT } from '@/lib/i18n/locale';
import { MyCases } from './MyCases';
import { Notice } from '@/components/primitives/Notice';
import { Skeleton, SkeletonRows } from '@/components/primitives/Skeleton';
import { buttonClass, linkCls, panelCls } from '@/components/primitives/styles';
import { DashboardFrame } from './DashboardFrame';

const isClient = (p: AdvocateProfile | ClientProfile | null): p is ClientProfile => !!p && !('enrollmentNumber' in p);

const CAL = '/account/calendar';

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
  const firstName = profile?.name.split(' ')[0];

  return (
    <DashboardFrame role="client">
      <div>
        <h1 className="font-display text-h1 font-medium">
          {profile === undefined ? <Skeleton className="inline-block h-9 w-60 align-middle" /> : t('Welcome, {name}', { name: firstName ?? t('there') })}
        </h1>
        <p className="mt-2 text-small text-muted">{formatLongDay(now, locale)}</p>
      </div>

      {/* Quick actions */}
      <section aria-label={t('Quick actions')} className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Link href="/ask" className={buttonClass({ size: 'md' })}>
          <MessageSquareText className="h-4 w-4" aria-hidden />
          {t('Ask a question')}
        </Link>
        <Link href="/discover" className={buttonClass({ variant: 'secondary', size: 'md' })}>
          <Search className="h-4 w-4" aria-hidden />
          {t('Find an advocate')}
        </Link>
        <Link href={CAL} className={buttonClass({ variant: 'secondary', size: 'md' })}>
          <Plus className="h-4 w-4" aria-hidden />
          {t('Add an appointment')}
        </Link>
      </section>

      <MyCases />

      {/* Next consultation, then the numbers */}
      <section aria-label={t('At a glance')} className="mt-6 space-y-4">
        <div className="rounded-panel border border-bronze/40 bg-bronze/[0.06] p-5 sm:p-6">
          <p className="text-small font-medium text-bronze-deep">{t('Next consultation')}</p>
          {events === null ? (
            <Skeleton className="mt-4 h-12 w-full max-w-md" />
          ) : nextConsult ? (
            <>
              <p className="mt-2 font-display text-h3 leading-snug">{nextConsult.sample ? t.opt(nextConsult.title) : nextConsult.title}</p>
              <p className="mt-1.5 text-small text-ink">
                {relativeDay(eventStart(nextConsult), locale)?.label ?? formatLongDay(eventStart(nextConsult), locale)}
                {!nextConsult.allDay && `, ${formatTime(eventStart(nextConsult), locale)}`}
                {nextConsult.withName && <span className="text-muted"> {t('with {name}', { name: nextConsult.sample ? t.opt(nextConsult.withName) : nextConsult.withName })}</span>}
              </p>
            </>
          ) : (
            <p className="mt-2 max-w-xl text-small text-muted">{t('No consultation scheduled. Find an advocate, then add the date here.')}</p>
          )}
        </div>
        <StatStrip
          label={t('At a glance')}
          items={[
            { label: 'Next 7 days', value: stats?.next7 ?? '–' },
            { label: 'Due this week', value: stats?.deadlines7 ?? '–' },
          ]}
        />
      </section>

      <div className="mt-6 grid grid-cols-1 gap-5 xl:grid-cols-[1.35fr_1fr]">
        <section className={`${panelCls} p-5 sm:p-6`} aria-labelledby="up-h">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 id="up-h" className="font-display text-h3 font-medium">{t('Coming up')}</h2>
            <Link href={CAL} className={`${linkCls} inline-flex min-h-11 items-center text-small`}>
              {t('Full calendar')}
            </Link>
          </div>
          {error ? (
            <Notice tone="danger">{t('Your appointments could not be loaded.')}</Notice>
          ) : events === null ? (
            <SkeletonRows rows={3} label={t('Loading')} />
          ) : (
            <UpcomingList events={upcoming} calendarHref={CAL} limit={6} />
          )}
        </section>

        <div className="space-y-5">
          <section className={`${panelCls} p-5`} aria-label={t('Month overview')}>
            <MiniMonth events={events ?? []} calendarHref={CAL} />
          </section>
          <section className={`${panelCls} p-5 sm:p-6`} aria-labelledby="det-h">
            <h2 id="det-h" className="font-display text-h3 font-medium">{t('Your details')}</h2>
            {profile === undefined ? (
              <div className="mt-5 space-y-3">
                {[0, 1, 2].map((i) => <Skeleton key={i} className="h-5" />)}
              </div>
            ) : profile === null ? (
              <p className="mt-4 text-small text-muted">{t('No client profile is stored on this device.')}</p>
            ) : (
              <dl className="mt-5 space-y-3 text-small">
                <div className="flex justify-between gap-4"><dt className="text-muted">{t('Name')}</dt><dd>{profile.name}</dd></div>
                {profile.email && (
                  <div className="flex justify-between gap-4"><dt className="text-muted">{t('Email')}</dt><dd className="text-caption">{profile.email}</dd></div>
                )}
                {profile.phone && (
                  <div className="flex justify-between gap-4"><dt className="text-muted">{t('Mobile')}</dt><dd className="font-mono text-caption">{profile.phone}</dd></div>
                )}
                {profile.language && (
                  <div className="flex justify-between gap-4"><dt className="text-muted">{t('Language')}</dt><dd lang={profile.language}>{languageLabel(profile.language)}</dd></div>
                )}
              </dl>
            )}
            {!USE_REAL_AUTH && (
              <p className="mt-5 border-t border-line-soft pt-4 text-caption text-muted">
                {t('Demo mode: your details and calendar are stored in this browser only.')}
              </p>
            )}
          </section>
        </div>
      </div>
    </DashboardFrame>
  );
}
