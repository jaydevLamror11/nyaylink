import type { CalendarEvent } from '@/lib/api/types';

const pad = (n: number) => String(n).padStart(2, '0');

export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const isDayKey = (v: string | null | undefined): v is string => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);
export const parseDayKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
export const addMonths = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth() + n, 1);
export const isSameMonth = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();

/** Six weeks, Monday first, so the grid height never jumps between months. */
export function monthGrid(month: Date): Date[] {
  const first = startOfMonth(month);
  const offset = (first.getDay() + 6) % 7;
  const start = addDays(first, -offset);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

export const WEEKDAYS_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const LOCALE = 'en-IN';
const timeFmt = new Intl.DateTimeFormat(LOCALE, { hour: 'numeric', minute: '2-digit', hour12: true });
const monthFmt = new Intl.DateTimeFormat(LOCALE, { month: 'long', year: 'numeric' });
const longDayFmt = new Intl.DateTimeFormat(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' });
const shortDayFmt = new Intl.DateTimeFormat(LOCALE, { weekday: 'short', day: 'numeric', month: 'short' });

export const formatTime = (d: Date) => timeFmt.format(d).toLowerCase();
export const formatMonth = (d: Date) => monthFmt.format(d);
export const formatLongDay = (d: Date) => longDayFmt.format(d);
export const formatShortDay = (d: Date) => shortDayFmt.format(d);

export const eventStart = (e: CalendarEvent) => new Date(e.start);
export const eventEnd = (e: CalendarEvent) =>
  e.allDay ? addDays(startOfDay(new Date(e.start)), 1) : new Date(new Date(e.start).getTime() + e.durationMin * 60000);

export function formatDuration(min: number) {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/** "Today", "Tomorrow", "In 3 days", "2 days ago", or null when far away. */
export function relativeDay(d: Date, now: Date = new Date()): string | null {
  const diff = Math.round((startOfDay(d).getTime() - startOfDay(now).getTime()) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  if (diff > 1 && diff <= 14) return `In ${diff} days`;
  if (diff < -1 && diff >= -14) return `${-diff} days ago`;
  return null;
}

/** Values for <input type="date"> and <input type="time">. */
export const toDateInput = (d: Date) => dayKey(d);
export const toTimeInput = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
export function fromInputs(date: string, time: string, allDay: boolean): Date {
  const [y, m, d] = date.split('-').map(Number);
  if (allDay) return new Date(y, m - 1, d);
  const [hh, mm] = time.split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm);
}

export function sortEvents(events: CalendarEvent[], dir: 'asc' | 'desc' = 'asc'): CalendarEvent[] {
  const sign = dir === 'asc' ? 1 : -1;
  return [...events].sort((a, b) => sign * (eventStart(a).getTime() - eventStart(b).getTime()));
}

export function groupByDay(events: CalendarEvent[]): Map<string, CalendarEvent[]> {
  const map = new Map<string, CalendarEvent[]>();
  for (const e of events) {
    const k = dayKey(eventStart(e));
    const list = map.get(k);
    if (list) list.push(e);
    else map.set(k, [e]);
  }
  return map;
}
