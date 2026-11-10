'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { CalendarEvent } from '@/lib/api';
import { addMonths, dayKey, formatLongDay, formatMonth, groupByDay, isSameMonth, monthGrid, startOfMonth, weekdaysShort } from '@/lib/calendar/dates';
import { eventTypeMeta } from '@/lib/calendar/event-meta';
import { useLocale, useT } from '@/lib/i18n/locale';

/** Compact month overview. Selecting a day opens the full calendar on that date. */
export function MiniMonth({ events, calendarHref }: { events: CalendarEvent[]; calendarHref: string }) {
  const router = useRouter();
  const t = useT();
  const { locale } = useLocale();
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const byDay = groupByDay(events.filter((e) => e.status !== 'cancelled'));
  const todayKey = dayKey(new Date());

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-[15px] font-medium">{formatMonth(month, locale)}</h3>
        <div className="flex gap-1">
          <button type="button" aria-label={t('Previous month')} onClick={() => setMonth(addMonths(month, -1))} className="flex h-8 w-8 items-center justify-center rounded-md text-[#6A6154] hover:text-[#1F1A12]">
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </button>
          <button type="button" aria-label={t('Next month')} onClick={() => setMonth(addMonths(month, 1))} className="flex h-8 w-8 items-center justify-center rounded-md text-[#6A6154] hover:text-[#1F1A12]">
            <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 text-center text-[10.5px] uppercase tracking-wider text-[#6A6154]" aria-hidden>
        {weekdaysShort(locale).map((w) => (
          <div key={w} className="pb-1.5">
            {locale === 'hi' ? w : w.slice(0, 2)}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-0.5">
        {monthGrid(month).map((d) => {
          const k = dayKey(d);
          const list = byDay.get(k) ?? [];
          const inMonth = isSameMonth(d, month);
          const isToday = k === todayKey;
          return (
            <button
              key={k}
              type="button"
              onClick={() => router.push(`${calendarHref}?date=${k}`)}
              aria-label={`${formatLongDay(d, locale)}, ${list.length === 1 ? t('1 event') : t('{n} events', { n: list.length })}`}
              className="group flex h-10 flex-col items-center justify-center gap-0.5 rounded-md hover:bg-[#EDE5D3]"
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-[12px] ${
                  isToday ? 'bg-[#8F6A2A] font-semibold text-[#FFFDF8]' : inMonth ? 'text-[#1F1A12]' : 'text-[#6A6154]/40'
                }`}
              >
                {d.getDate()}
              </span>
              <span className="flex h-1.5 gap-0.5" aria-hidden>
                {list.slice(0, 3).map((e) => (
                  <span key={e.id} className="h-1 w-1 rounded-full" style={{ backgroundColor: eventTypeMeta(e.type).color, opacity: inMonth ? 1 : 0.4 }} />
                ))}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
