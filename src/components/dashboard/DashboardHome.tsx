'use client';

import Link from 'next/link';
import { PITCH_LAWYER } from '@/lib/api/pitch-demo';
import { useEffect, useMemo, useState } from 'react';
import { CalendarClock, Plus } from 'lucide-react';
import { api, USE_REAL_AUTH, type AdvocateProfile, type AvailabilityRule, type ClientProfile } from '@/lib/api';
import { barCouncilName } from '@/lib/constants/bar-councils';
import { CONSULTATION_MODES, practiceAreaLabel } from '@/lib/constants/practice-areas';
import { languageLabel } from '@/lib/language-options';
import { useEvents } from '@/lib/calendar/use-events';
import { eventStats, upcomingEvents } from '@/lib/calendar/stats';
import { formatLongDay, nowWall } from '@/lib/calendar/dates';
import { MiniMonth } from '@/components/calendar/MiniMonth';
import { StatStrip, UpcomingList } from '@/components/calendar/summary';
import { useLocale, useT } from '@/lib/i18n/locale';
import { Button } from '@/components/primitives/Button';
import { Notice } from '@/components/primitives/Notice';
import { Skeleton, SkeletonRows } from '@/components/primitives/Skeleton';
import { buttonClass, linkCls, panelCls } from '@/components/primitives/styles';
import { AvailabilityPanel } from './AvailabilityPanel';
import { DashboardFrame } from './DashboardFrame';
import { LeadsPanel } from './LeadsPanel';
import { ProfileEditor } from './ProfileEditor';

const isAdvocate = (p: AdvocateProfile | ClientProfile | null): p is AdvocateProfile =>
  !!p && 'enrollmentNumber' in p;

const CAL = '/dashboard/calendar';

export function DashboardHome({ pendingOnly, focusedLeadId }: { pendingOnly: boolean; focusedLeadId?: string }) {
  const t = useT();
  const { locale } = useLocale();
  const [profile, setProfile] = useState<AdvocateProfile | null | undefined>(undefined);
  const { events, error } = useEvents();
  const [editing, setEditing] = useState(false);
  // The saved weekly hours: null while loading. Owned here because an empty schedule also drives the prompt below.
  const [hours, setHours] = useState<AvailabilityRule[] | null>(null);

  // Profile, hours and events load side by side; none waits for another.
  useEffect(() => {
    api.getProfile().then((p) => setProfile(isAdvocate(p) ? p : null)).catch(() => undefined);
    api.getAvailability().then(setHours).catch(() => setHours([]));
  }, []);

  const now = nowWall();
  const stats = useMemo(() => (events ? eventStats(events) : null), [events]);
  const upcoming = useMemo(() => (events ? upcomingEvents(events) : []), [events]);
  const firstName = profile?.name.split(' ')[0];
  const isDemo = profile?.id === PITCH_LAWYER.id;

  return (
    <DashboardFrame role="advocate">
      {profile?.verificationStatus === 'pending' && (
        <Notice tone="info" className="nl-fade-up mb-6">
          {t('Your profile is under review. We verify your enrollment details before you appear in the directory.')}
        </Notice>
      )}
      {profile?.verificationStatus === 'rejected' && (
        <Notice tone="danger" role="alert" className="nl-fade-up mb-6">
          {t("Your profile couldn't be verified: {reason}. Update your details or contact support.", {
            reason: profile.rejectionReason?.trim().replace(/[.\s]+$/, '') || t('no reason was recorded'),
          })}
        </Notice>
      )}

      {hours !== null && hours.length === 0 && (
        <section aria-labelledby="hours-h" className="nl-fade-up mb-6 flex flex-col gap-4 rounded-panel border border-bronze bg-bronze/10 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-start gap-3.5">
            <CalendarClock className="mt-0.5 h-6 w-6 shrink-0 text-bronze-deep" aria-hidden />
            <div>
              <h2 id="hours-h" className="font-display text-h3 font-medium">{t('Set your consultation hours to start receiving requests')}</h2>
              <p className="mt-1 text-small text-muted">{t('Clients can only request a consultation in the hours you open. Until then, your profile shows no bookable times.')}</p>
            </div>
          </div>
          <Link href="#availability" className={`${buttonClass({ size: 'md' })} shrink-0`}>
            {t('Set hours')}
          </Link>
        </section>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-h1 font-medium">
            {profile === undefined ? <Skeleton className="inline-block h-9 w-60 align-middle" /> : t('Welcome, {name}', { name: firstName ? t.opt(firstName) : t('Advocate') })}
          </h1>
          <p className="mt-2 text-small text-muted">{formatLongDay(now, locale)}</p>
        </div>
        <Link href={CAL} className={buttonClass({ size: 'md' })}>
          <Plus className="h-4 w-4" aria-hidden />
          {t('Add to calendar')}
        </Link>
      </div>

      {/* Needs attention first */}
      {stats && stats.needsUpdate > 0 && (
        <Notice tone="warning" className="mt-6">
          {stats.needsUpdate === 1 ? t('1 past event is still marked scheduled.') : t('{n} past events are still marked scheduled.', { n: stats.needsUpdate })}{' '}
          <Link href={CAL} className={linkCls}>
            {t('Review in calendar')}
          </Link>
        </Notice>
      )}

      <div className="mt-6">
        <StatStrip
          label={t('At a glance')}
          items={[
            { label: 'Today', value: stats?.today ?? '–', accent: true },
            { label: 'Next 7 days', value: stats?.next7 ?? '–' },
            { label: 'Consultations', value: stats?.consultations ?? '–' },
            { label: 'Deadlines this week', value: stats?.deadlines7 ?? '–' },
          ]}
        />
      </div>

      <div className="mt-6">
        <LeadsPanel pendingOnly={pendingOnly} focusedLeadId={focusedLeadId} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 xl:grid-cols-[1.35fr_1fr]">
        <section className={`${panelCls} p-5 sm:p-6`} aria-labelledby="up-h">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 id="up-h" className="font-display text-h3 font-medium">{t('Up next')}</h2>
            <Link href={CAL} className={`${linkCls} inline-flex min-h-11 items-center text-small`}>
              {t('Full calendar')}
            </Link>
          </div>
          {error ? (
            <Notice tone="danger">{t('Your schedule could not be loaded.')}</Notice>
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

          <section className={`${panelCls} p-5 sm:p-6`} aria-labelledby="profile-h">
            <div className="flex items-start justify-between gap-3">
              <h2 id="profile-h" className="font-display text-h3 font-medium">{t('Your listing')}</h2>
              {profile && (
                <span className="rounded-full border border-bronze/40 px-2.5 py-1 text-caption text-bronze-deep">
                  {isDemo ? 'Fictional demo profile' : !USE_REAL_AUTH ? t('Demo check') : profile.verificationStatus === 'verified' ? t('Enrollment verified') : profile.verificationStatus === 'rejected' ? t('Not verified') : t('Under review')}
                </span>
              )}
            </div>
            {profile === undefined ? (
              <div className="mt-5 space-y-3">
                {[0, 1, 2].map((i) => <Skeleton key={i} className="h-5" />)}
              </div>
            ) : profile === null ? (
              <p className="mt-4 text-small text-muted">
                {!USE_REAL_AUTH ? t('No advocate profile is stored on this device. Profiles live in this browser while NyayLink runs in demo mode.') : t('Your profile could not be loaded.')}
              </p>
            ) : (
              <>
                <dl className="mt-5 space-y-3 text-small">
                  <Row k={t('Name on roll')} v={profile.name} />
                  <Row k={t('City')} v={t.opt(profile.city)} />
                  {!isDemo && (
                    <>
                      <Row k={t('Bar Council')} v={t(barCouncilName(profile.barCouncil))} />
                      <Row k={t('Enrollment')} v={`${profile.enrollmentNumber} · ${profile.enrollmentYear}`} mono />
                    </>
                  )}
                  <Row k={t('Indicative fee')} v={`₹${profile.feeInr.toLocaleString('en-IN')}`} />
                  <Row k={t('Modes')} v={profile.modes.map((m) => t(CONSULTATION_MODES.find((c) => c.id === m)?.label ?? m)).join(', ')} />
                  <Row k={t('Languages')} v={profile.languages.map(languageLabel).join(', ')} />
                </dl>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {profile.practiceAreas.map((p) => (
                    <span key={p} className="rounded-full border border-bronze/30 px-2.5 py-1 text-caption text-bronze-deep">{t(practiceAreaLabel(p))}</span>
                  ))}
                </div>
                {!isDemo && (
                  <Button variant="secondary" size="sm" className="mt-5" onClick={() => setEditing(true)}>
                    {t('Edit listing')}
                  </Button>
                )}
                <p className="mt-5 border-t border-line-soft pt-4 text-caption text-muted">
                  {!USE_REAL_AUTH ? t('Not verified with any Bar Council. Listings are neutral: no paid ranking, no ratings, no testimonials.') : t('Listings are neutral: no paid ranking, no ratings, no testimonials.')}{' '}
                  <Link href="/discover" className={linkCls}>{t('See the directory')}</Link>
                </p>
              </>
            )}
          </section>

          <AvailabilityPanel saved={hours} onSavedChange={setHours} />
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
