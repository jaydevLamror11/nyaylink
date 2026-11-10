'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CalendarCheck, CalendarClock, CalendarDays, Gavel, Plus, X } from 'lucide-react';
import { api, type AdvocateProfile, type ClientProfile } from '@/lib/api';
import { barCouncilName } from '@/lib/constants/bar-councils';
import { CONSULTATION_MODES, practiceAreaLabel } from '@/lib/constants/practice-areas';
import { languageLabel } from '@/lib/language-options';
import { useEvents } from '@/lib/calendar/use-events';
import { eventStats, upcomingEvents } from '@/lib/calendar/stats';
import { formatLongDay } from '@/lib/calendar/dates';
import { MiniMonth } from '@/components/calendar/MiniMonth';
import { StatCard, UpcomingList } from '@/components/calendar/summary';
import { DASHBOARD_BANNER_KEY } from '@/components/auth/AdvocateSignup';
import { useLocale, useT } from '@/lib/i18n/locale';
import { DashboardFrame } from './DashboardFrame';

const isAdvocate = (p: AdvocateProfile | ClientProfile | null): p is AdvocateProfile =>
  !!p && 'enrollmentNumber' in p;

const card = 'rounded-xl border border-[rgba(31,26,18,0.12)] bg-[#FFFFFF]';
const CAL = '/dashboard/calendar';

export function DashboardHome() {
  const t = useT();
  const { locale } = useLocale();
  const [profile, setProfile] = useState<AdvocateProfile | null | undefined>(undefined);
  const [banner, setBanner] = useState(false);
  const { events, error } = useEvents();

  useEffect(() => {
    // One-time banner: read and clear the flag set at signup.
    if (window.sessionStorage.getItem(DASHBOARD_BANNER_KEY)) {
      window.sessionStorage.removeItem(DASHBOARD_BANNER_KEY);
      setBanner(true);
    }
    api.getProfile().then((p) => setProfile(isAdvocate(p) ? p : null));
  }, []);

  const now = new Date();
  const stats = useMemo(() => (events ? eventStats(events) : null), [events]);
  const upcoming = useMemo(() => (events ? upcomingEvents(events) : []), [events]);
  const firstName = profile?.name.split(' ')[0];

  return (
    <DashboardFrame role="advocate">
      {banner && (
        <div role="status" className="nl-fade-up mb-6 flex items-start justify-between gap-4 rounded-lg border border-[rgba(143,106,42,0.4)] bg-[rgba(143,106,42,0.06)] px-4 py-3.5 text-[14px] text-[#1F1A12]">
          <p>{t('Your profile has been submitted.')} <span className="text-[#6A6154]">{t('(Demo: enrollment check auto-approved.)')}</span></p>
          <button type="button" onClick={() => setBanner(false)} aria-label={t('Dismiss')} className="text-[#6A6154] hover:text-[#1F1A12]">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12px] uppercase tracking-[0.2em] text-[#8F6A2A]">{formatLongDay(now, locale)}</p>
          <h1 className="mt-2 font-playfair text-[30px] font-medium leading-tight sm:text-[38px]">
            {profile === undefined ? <span className="inline-block h-9 w-60 animate-pulse rounded bg-[#FFFFFF] align-middle" /> : t('Welcome, {name}', { name: firstName ? t.opt(firstName) : t('Advocate') })}
          </h1>
        </div>
        <Link
          href={CAL}
          className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#8F6A2A] px-5 text-[14.5px] font-medium text-[#FFFDF8] transition-colors hover:bg-[#7A5A22]"
        >
          <Plus className="h-4 w-4" aria-hidden />
          {t('Add to calendar')}
        </Link>
      </div>

      {/* At a glance */}
      <section aria-label={t('At a glance')} className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Today" value={stats?.today ?? '–'} hint="Items left on today's schedule" icon={<CalendarClock className="h-[18px] w-[18px]" aria-hidden />} accent />
        <StatCard label="Next 7 days" value={stats?.next7 ?? '–'} hint="Appointments, hearings and deadlines" icon={<CalendarDays className="h-[18px] w-[18px]" aria-hidden />} />
        <StatCard label="Consultations" value={stats?.consultations ?? '–'} hint="Upcoming and scheduled" icon={<CalendarCheck className="h-[18px] w-[18px]" aria-hidden />} />
        <StatCard label="Deadlines this week" value={stats?.deadlines7 ?? '–'} hint="Filings and due dates" icon={<Gavel className="h-[18px] w-[18px]" aria-hidden />} />
      </section>

      {stats && stats.needsUpdate > 0 && (
        <Link href={`${CAL}`} className="mt-4 flex items-center gap-3 rounded-lg border border-[rgba(180,69,43,0.4)] bg-[rgba(180,69,43,0.07)] px-4 py-3 text-[14px] text-[#1F1A12] hover:border-[#B4452B]">
          <AlertCircle className="h-4 w-4 shrink-0 text-[#A33F27]" aria-hidden />
          <span>
            {stats.needsUpdate === 1 ? t('1 past event is still marked scheduled.') : t('{n} past events are still marked scheduled.', { n: stats.needsUpdate })} <span className="text-[#A33F27] underline-offset-4 hover:underline">{t('Review in calendar')}</span>
          </span>
        </Link>
      )}

      <div className="mt-8 grid grid-cols-1 gap-5 xl:grid-cols-[1.35fr_1fr]">
        <section className={`${card} p-5 sm:p-6`} aria-labelledby="up-h">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 id="up-h" className="font-playfair text-[22px] font-medium">{t('Up next')}</h2>
            <Link href={CAL} className="text-[13.5px] text-[#8F6A2A] underline-offset-4 hover:underline">
              {t('Full calendar')}
            </Link>
          </div>
          {error ? (
            <p className="text-[14px] text-[#6A6154]">{t('Your schedule could not be loaded.')}</p>
          ) : events === null ? (
            <div className="space-y-2.5" aria-busy="true">
              {[0, 1, 2].map((i) => <div key={i} className="h-16 animate-pulse rounded-lg bg-[#F4EEE2]" />)}
            </div>
          ) : (
            <UpcomingList events={upcoming} calendarHref={CAL} limit={6} />
          )}
        </section>

        <div className="space-y-5">
          <section className={`${card} p-5`} aria-label={t('Month overview')}>
            <MiniMonth events={events ?? []} calendarHref={CAL} />
          </section>

          <section className={`${card} p-5 sm:p-6`} aria-labelledby="profile-h">
            <div className="flex items-start justify-between gap-3">
              <h2 id="profile-h" className="font-playfair text-[20px] font-medium">{t('Your listing')}</h2>
              {profile && (
                <span className="rounded-full border border-[rgba(143,106,42,0.35)] px-2.5 py-1 text-[11px] text-[#8F6A2A]">
                  {t('Demo check')}
                </span>
              )}
            </div>
            {profile === undefined ? (
              <div className="mt-5 space-y-3">
                {[0, 1, 2].map((i) => <div key={i} className="h-5 animate-pulse rounded bg-[#F4EEE2]" />)}
              </div>
            ) : profile === null ? (
              <p className="mt-4 text-[14px] leading-relaxed text-[#6A6154]">
                {t('No advocate profile is stored on this device. Profiles live in this browser while NyayLink runs in demo mode.')}
              </p>
            ) : (
              <>
                <dl className="mt-5 space-y-3 text-[14px]">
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
                    <span key={p} className="rounded-full border border-[rgba(143,106,42,0.3)] px-2.5 py-1 text-[12.5px] text-[#7A5820]">{t(practiceAreaLabel(p))}</span>
                  ))}
                </div>
                <p className="mt-5 border-t border-[rgba(31,26,18,0.08)] pt-4 text-[12.5px] leading-relaxed text-[#6A6154]">
                  {t('Not verified with any Bar Council. Listings are neutral: no paid ranking, no ratings, no testimonials.')}{' '}
                  <Link href="/discover" className="text-[#8F6A2A] underline-offset-4 hover:underline">{t('See the directory')}</Link>
                </p>
              </>
            )}
          </section>
        </div>
      </div>
    </DashboardFrame>
  );
}

function Row({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="shrink-0 text-[#6A6154]">{k}</dt>
      <dd className={`text-right text-[#1F1A12] ${mono ? 'font-mono text-[13px]' : ''}`}>{v}</dd>
    </div>
  );
}
