'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { CalendarPlus } from 'lucide-react';
import type { CalendarEvent } from '@/lib/api';
import { eventStart, groupByDay, formatLongDay, relativeDay, parseDayKey } from '@/lib/calendar/dates';
import { useLocale, useT } from '@/lib/i18n/locale';
import { EventRow } from './EventRow';

export function StatCard({ label, value, hint, icon, accent }: { label: string; value: number | string; hint?: string; icon: ReactNode; accent?: boolean }) {
  const t = useT();
  return (
    <div className="rounded-xl border border-[rgba(31,26,18,0.12)] bg-[#FFFFFF] p-5">
      <div className="flex items-center justify-between">
        <p className="text-[13px] text-[#6A6154]">{t(label)}</p>
        <span className={accent ? 'text-[#8F6A2A]' : 'text-[#6A6154]'}>{icon}</span>
      </div>
      <p className={`mt-3 font-playfair text-[34px] leading-none ${accent ? 'text-[#7A5820]' : 'text-[#1F1A12]'}`}>{value}</p>
      {hint && <p className="mt-2 text-[12.5px] leading-snug text-[#6A6154]">{t(hint)}</p>}
    </div>
  );
}

/** Read-only list of upcoming events grouped by day, linking through to the calendar. */
export function UpcomingList({ events, limit = 6, calendarHref }: { events: CalendarEvent[]; limit?: number; calendarHref: string }) {
  const t = useT();
  const { locale } = useLocale();
  const shown = events.slice(0, limit);
  if (shown.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-[rgba(31,26,18,0.14)] px-5 py-9 text-center">
        <CalendarPlus className="mx-auto h-6 w-6 text-[#8F6A2A]" strokeWidth={1.5} aria-hidden />
        <p className="mt-3 text-[14.5px] text-[#1F1A12]">{t('Nothing coming up.')}</p>
        <p className="mt-1 text-[13px] text-[#6A6154]">{t('Add an appointment, hearing, deadline or reminder in your calendar.')}</p>
        <Link href={calendarHref} className="mt-4 inline-block text-[14px] text-[#8F6A2A] underline-offset-4 hover:underline">
          {t('Open calendar')}
        </Link>
      </div>
    );
  }
  const groups = Array.from(groupByDay(shown).entries());
  return (
    <div className="space-y-5">
      {groups.map(([k, list]) => {
        const d = parseDayKey(k);
        const rel = relativeDay(d, locale);
        return (
          <div key={k}>
            <p className="mb-2 flex items-baseline gap-2 text-[13px]">
              <span className="font-medium text-[#1F1A12]">{formatLongDay(d, locale)}</span>
              {rel && <span className={rel.kind === 'today' ? 'text-[#8F6A2A]' : 'text-[#6A6154]'}>{rel.label}</span>}
            </p>
            <div className="space-y-2">
              {list
                .sort((a, b) => eventStart(a).getTime() - eventStart(b).getTime())
                .map((e) => (
                  <Link key={e.id} href={`${calendarHref}?date=${k}`} className="block rounded-lg focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#8F6A2A]">
                    <EventRow event={e} />
                  </Link>
                ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
