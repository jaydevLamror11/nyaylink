'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { CalendarCheck, CalendarClock, FileClock, MessageSquareText, Plus, Search } from 'lucide-react';
import { api, type AdvocateProfile, type ClientProfile } from '@/lib/api';
import { languageLabel } from '@/lib/language-options';
import { useEvents } from '@/lib/calendar/use-events';
import { eventStats, upcomingEvents } from '@/lib/calendar/stats';
import { formatLongDay, formatTime, eventStart, relativeDay } from '@/lib/calendar/dates';
import { MiniMonth } from '@/components/calendar/MiniMonth';
import { StatCard, UpcomingList } from '@/components/calendar/summary';
import { useLocale, useT } from '@/lib/i18n/locale';
import { DashboardFrame } from './DashboardFrame';

const isClient = (p: AdvocateProfile | ClientProfile | null): p is ClientProfile => !!p && !('enrollmentNumber' in p);

const card = 'rounded-xl border border-[rgba(31,26,18,0.12)] bg-[#FFFFFF]';
const CAL = '/account/calendar';

export function ClientHome() {
  const t = useT();
  const { locale } = useLocale();
  const [profile, setProfile] = useState<ClientProfile | null | undefined>(undefined);
  const { events, error } = useEvents();

  useEffect(() => {
    api.getProfile().then((p) => setProfile(isClient(p) ? p : null));
  }, []);

  const now = new Date();
  const stats = useMemo(() => (events ? eventStats(events) : null), [events]);
  const upcoming = useMemo(() => (events ? upcomingEvents(events) : []), [events]);
  const nextConsult = upcoming.find((e) => e.type === 'consultation');
  const firstName = profile?.name.split(' ')[0];

  return (
    <DashboardFrame role="client">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12px] uppercase tracking-[0.2em] text-[#8F6A2A]">{formatLongDay(now, locale)}</p>
          <h1 className="mt-2 font-playfair text-[30px] font-medium leading-tight sm:text-[38px]">
            {profile === undefined ? <span className="inline-block h-9 w-60 animate-pulse rounded bg-[#FFFFFF] align-middle" /> : t('Welcome, {name}', { name: firstName ?? t('there') })}
          </h1>
          <p className="mt-2 max-w-xl text-[15px] text-[#6A6154]">{t('Keep your consultations, court dates and document deadlines in one place.')}</p>
        </div>
      </div>

      {/* Quick actions */}
      <section aria-label={t('Quick actions')} className="mt-8 grid gap-3 sm:grid-cols-3">
        <Action href="/ask" icon={<MessageSquareText className="h-5 w-5" aria-hidden />} title={t('Ask a question')} body={t('Describe your situation in your own words.')} primary />
        <Action href="/discover" icon={<Search className="h-5 w-5" aria-hidden />} title={t('Find an advocate')} body={t('Filter by area, language and mode.')} />
        <Action href={CAL} icon={<Plus className="h-5 w-5" aria-hidden />} title={t('Add an appointment')} body={t('Track a consultation or a due date.')} />
      </section>

      {/* Next appointment + stats */}
      <section aria-label={t('At a glance')} className="mt-6 grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-[1.4fr_1fr_1fr]">
        <div className="rounded-xl border border-[rgba(143,106,42,0.35)] bg-[rgba(143,106,42,0.05)] p-5">
          <div className="flex items-center justify-between">
            <p className="text-[13px] text-[#7A5820]">{t('Next consultation')}</p>
            <CalendarCheck className="h-[18px] w-[18px] text-[#8F6A2A]" aria-hidden />
          </div>
          {events === null ? (
            <div className="mt-4 h-12 animate-pulse rounded bg-[#F4EEE2]" />
          ) : nextConsult ? (
            <>
              <p className="mt-3 font-playfair text-[22px] leading-snug">{nextConsult.sample ? t.opt(nextConsult.title) : nextConsult.title}</p>
              <p className="mt-1.5 text-[14px] text-[#1F1A12]/85">
                {relativeDay(eventStart(nextConsult), locale)?.label ?? formatLongDay(eventStart(nextConsult), locale)}
                {!nextConsult.allDay && `, ${formatTime(eventStart(nextConsult), locale)}`}
                {nextConsult.withName && <span className="text-[#6A6154]"> {t('with {name}', { name: nextConsult.sample ? t.opt(nextConsult.withName) : nextConsult.withName })}</span>}
              </p>
            </>
          ) : (
            <p className="mt-3 text-[14px] leading-relaxed text-[#6A6154]">{t('No consultation scheduled. Find an advocate, then add the date here.')}</p>
          )}
        </div>
        <StatCard label="Next 7 days" value={stats?.next7 ?? '–'} hint="Everything on your calendar" icon={<CalendarClock className="h-[18px] w-[18px]" aria-hidden />} />
        <StatCard label="Due this week" value={stats?.deadlines7 ?? '–'} hint="Documents and deadlines" icon={<FileClock className="h-[18px] w-[18px]" aria-hidden />} />
      </section>

      <div className="mt-6 grid grid-cols-1 gap-5 xl:grid-cols-[1.35fr_1fr]">
        <section className={`${card} p-5 sm:p-6`} aria-labelledby="up-h">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 id="up-h" className="font-playfair text-[22px] font-medium">{t('Coming up')}</h2>
            <Link href={CAL} className="text-[13.5px] text-[#8F6A2A] underline-offset-4 hover:underline">
              {t('Full calendar')}
            </Link>
          </div>
          {error ? (
            <p className="text-[14px] text-[#6A6154]">{t('Your appointments could not be loaded.')}</p>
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
          <section className={`${card} p-5 sm:p-6`} aria-labelledby="det-h">
            <h2 id="det-h" className="font-playfair text-[20px] font-medium">{t('Your details')}</h2>
            {profile === undefined ? (
              <div className="mt-5 space-y-3">
                {[0, 1, 2].map((i) => <div key={i} className="h-5 animate-pulse rounded bg-[#F4EEE2]" />)}
              </div>
            ) : profile === null ? (
              <p className="mt-4 text-[14px] leading-relaxed text-[#6A6154]">{t('No client profile is stored on this device.')}</p>
            ) : (
              <dl className="mt-5 space-y-3 text-[14px]">
                <div className="flex justify-between gap-4"><dt className="text-[#6A6154]">{t('Name')}</dt><dd>{profile.name}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-[#6A6154]">{t('Mobile')}</dt><dd className="font-mono text-[13px]">{profile.phone}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-[#6A6154]">{t('Language')}</dt><dd lang={profile.language}>{languageLabel(profile.language)}</dd></div>
              </dl>
            )}
            <p className="mt-5 border-t border-[rgba(31,26,18,0.08)] pt-4 text-[12.5px] leading-relaxed text-[#6A6154]">
              {t('Demo mode: your details and calendar are stored in this browser only.')}
            </p>
          </section>
        </div>
      </div>
    </DashboardFrame>
  );
}

function Action({ href, icon, title, body, primary }: { href: string; icon: React.ReactNode; title: string; body: string; primary?: boolean }) {
  return (
    <Link
      href={href}
      className={`group flex items-start gap-4 rounded-xl border p-5 transition-colors ${
        primary ? 'border-[#8F6A2A] bg-[#8F6A2A] text-[#FFFDF8] hover:bg-[#7A5A22]' : 'border-[rgba(31,26,18,0.12)] bg-[#FFFFFF] hover:border-[#8F6A2A]'
      }`}
    >
      <span className={primary ? 'mt-0.5 text-[#FFFDF8]' : 'mt-0.5 text-[#8F6A2A]'}>{icon}</span>
      <span>
        <span className={`block text-[15.5px] font-medium ${primary ? '' : 'text-[#1F1A12]'}`}>{title}</span>
        <span className={`mt-0.5 block text-[13px] leading-snug ${primary ? 'text-[#FFFDF8]/75' : 'text-[#6A6154]'}`}>{body}</span>
      </span>
    </Link>
  );
}
