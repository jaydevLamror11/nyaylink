'use client';

import Link from 'next/link';
import { CalendarPlus } from 'lucide-react';
import type { CalendarEvent } from '@/lib/api';
import { eventStart, groupByDay, formatLongDay, relativeDay, parseDayKey } from '@/lib/calendar/dates';
import { useLocale, useT } from '@/lib/i18n/locale';
import { linkCls } from '@/components/primitives/styles';
import { EventRow } from './EventRow';

/** A row of plain figures separated by hairlines. Reads as one summary, not a grid of tiles. */
export function StatStrip({ items, label }: { items: { label: string; value: number | string; accent?: boolean }[]; label: string }) {
  const t = useT();
  return (
    <dl aria-label={label} className="grid divide-x divide-line-soft rounded-panel border border-line bg-raised" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
      {items.map((i) => (
        <div key={i.label} className="flex min-w-0 flex-col-reverse px-3 py-3 sm:px-5 sm:py-4">
          <dt className="mt-2 text-caption text-muted">{t(i.label)}</dt>
          <dd className={`font-display text-h2 leading-none ${i.accent ? 'text-bronze-deep' : 'text-ink'}`}>{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Read-only list of upcoming events grouped by day, linking through to the calendar. */
export function UpcomingList({ events, limit = 6, calendarHref }: { events: CalendarEvent[]; limit?: number; calendarHref: string }) {
  const t = useT();
  const { locale } = useLocale();
  const shown = events.slice(0, limit);
  if (shown.length === 0) {
    return (
      <div className="rounded-control border border-dashed border-line px-5 py-9 text-center">
        <CalendarPlus className="mx-auto h-6 w-6 text-bronze-deep" strokeWidth={1.5} aria-hidden />
        <p className="mt-3 text-small font-medium text-ink">{t('Nothing coming up.')}</p>
        <p className="mt-1 text-caption text-muted">{t('Add an appointment, hearing, deadline or reminder in your calendar.')}</p>
        <Link href={calendarHref} className={`${linkCls} mt-4 inline-block text-small`}>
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
            <p className="mb-2 flex items-baseline gap-2 text-caption">
              <span className="font-medium text-ink">{formatLongDay(d, locale)}</span>
              {rel && <span className={rel.kind === 'today' ? 'text-bronze-deep' : 'text-muted'}>{rel.label}</span>}
            </p>
            <div className="space-y-2">
              {list
                .sort((a, b) => eventStart(a).getTime() - eventStart(b).getTime())
                .map((e) => (
                  <Link key={e.id} href={`${calendarHref}?date=${k}`} className="block rounded-control">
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
