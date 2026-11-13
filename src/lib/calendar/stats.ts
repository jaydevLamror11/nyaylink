import type { CalendarEvent } from '@/lib/api/types';
import { addDays, dayKey, eventEnd, eventStart, nowWall, sortEvents, startOfDay } from './dates';

/** `now` is an IST wall date (see dates.ts). Scheduled events that have not finished yet, soonest first. */
export function upcomingEvents(events: CalendarEvent[], now: Date = nowWall()): CalendarEvent[] {
  return sortEvents(
    events.filter((e) => e.status === 'scheduled' && eventEnd(e).getTime() >= now.getTime()),
    'asc',
  );
}

export function eventStats(events: CalendarEvent[], now: Date = nowWall()) {
  const today = dayKey(now);
  const weekEnd = addDays(startOfDay(now), 8).getTime();
  const todayStart = startOfDay(now).getTime();
  const open = events.filter((e) => e.status === 'scheduled');
  const inNext7 = open.filter((e) => {
    const t = eventStart(e).getTime();
    return t >= todayStart && t < weekEnd;
  });
  return {
    today: open.filter((e) => dayKey(eventStart(e)) === today).length,
    next7: inNext7.length,
    consultations: upcomingEvents(events, now).filter((e) => e.type === 'consultation').length,
    deadlines7: inNext7.filter((e) => e.type === 'deadline').length,
    needsUpdate: open.filter((e) => eventEnd(e).getTime() < now.getTime()).length,
  };
}
