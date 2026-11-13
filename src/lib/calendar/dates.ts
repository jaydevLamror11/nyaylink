import type { CalendarEvent } from '@/lib/api/types';

/**
 * NyayLink operates in India, so the calendar shows every booking and event by its Asia/Kolkata date and time,
 * whatever timezone the browser is in.
 *
 * A "wall" date is a Date whose UTC fields hold the IST wall-clock (a plain Date cannot carry a second timezone).
 * All helpers here take and return wall dates and read them with the getUTC* methods, so the browser's own timezone
 * (and its daylight saving) never enters. Convert with `toWall` (instant -> wall) and `fromWall` (wall -> instant).
 */
const IST_OFFSET_MS = 330 * 60000;
const pad = (n: number) => String(n).padStart(2, '0');

export const toWall = (instant: Date): Date => new Date(instant.getTime() + IST_OFFSET_MS);
export const fromWall = (wall: Date): Date => new Date(wall.getTime() - IST_OFFSET_MS);
/** The current IST wall-clock. */
export const nowWall = (): Date => toWall(new Date());

export const dayKey = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
export const isDayKey = (v: string | null | undefined): v is string => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);
export const parseDayKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
export const startOfDay = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
export const addDays = (d: Date, n: number) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + n));
export const startOfMonth = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
export const addMonths = (d: Date, n: number) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));
export const isSameMonth = (a: Date, b: Date) => a.getUTCFullYear() === b.getUTCFullYear() && a.getUTCMonth() === b.getUTCMonth();

/** Six weeks, Monday first, so the grid height never jumps between months. */
export function monthGrid(month: Date): Date[] {
  const first = startOfMonth(month);
  const offset = (first.getUTCDay() + 6) % 7;
  const start = addDays(first, -offset);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

export type DateLocale = 'en' | 'hi';
const tag = (l: DateLocale) => (l === 'hi' ? 'hi-IN' : 'en-IN');

const fmtCache = new Map<string, Intl.DateTimeFormat>();
function fmt(l: DateLocale, key: string, opts: Intl.DateTimeFormatOptions) {
  const id = `${l}:${key}`;
  let f = fmtCache.get(id);
  if (!f) {
    f = new Intl.DateTimeFormat(tag(l), { ...opts, timeZone: 'UTC' }); // wall dates carry IST in their UTC fields
    fmtCache.set(id, f);
  }
  return f;
}

/** Monday first, to match monthGrid. */
export const weekdaysShort = (l: DateLocale = 'en') =>
  Array.from({ length: 7 }, (_, i) => fmt(l, 'wd', { weekday: 'short' }).format(new Date(Date.UTC(2024, 0, 1 + i))));

export const formatTime = (d: Date, l: DateLocale = 'en') =>
  fmt(l, 'time', { hour: 'numeric', minute: '2-digit', hour12: true }).format(d).toLowerCase();
export const formatMonth = (d: Date, l: DateLocale = 'en') => fmt(l, 'month', { month: 'long', year: 'numeric' }).format(d);
export const formatLongDay = (d: Date, l: DateLocale = 'en') =>
  fmt(l, 'long', { weekday: 'long', day: 'numeric', month: 'long' }).format(d);
export const formatShortDay = (d: Date, l: DateLocale = 'en') =>
  fmt(l, 'short', { weekday: 'short', day: 'numeric', month: 'short' }).format(d);

/** When the event starts, as an IST wall date. */
export const eventStart = (e: CalendarEvent) => toWall(new Date(e.start));
export const eventEnd = (e: CalendarEvent) =>
  e.allDay ? addDays(startOfDay(eventStart(e)), 1) : new Date(eventStart(e).getTime() + e.durationMin * 60000);

export function formatDuration(min: number, l: DateLocale = 'en') {
  const hi = l === 'hi';
  if (min < 60) return hi ? `${min} मिनट` : `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (hi) return m ? `${h} घंटा ${m} मिनट` : `${h} घंटा`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export type RelativeDay = { kind: 'today' | 'tomorrow' | 'yesterday' | 'ahead' | 'ago'; days: number; label: string };

/** "Today", "Tomorrow", "In 3 days", "2 days ago", or null when far away. */
export function relativeDay(d: Date, l: DateLocale = 'en', now: Date = nowWall()): RelativeDay | null {
  const diff = Math.round((startOfDay(d).getTime() - startOfDay(now).getTime()) / 86400000);
  const hi = l === 'hi';
  if (diff === 0) return { kind: 'today', days: 0, label: hi ? 'आज' : 'Today' };
  if (diff === 1) return { kind: 'tomorrow', days: 1, label: hi ? 'कल' : 'Tomorrow' };
  if (diff === -1) return { kind: 'yesterday', days: -1, label: hi ? 'बीता कल' : 'Yesterday' };
  if (diff > 1 && diff <= 14) return { kind: 'ahead', days: diff, label: hi ? `${diff} दिन में` : `In ${diff} days` };
  if (diff < -1 && diff >= -14) return { kind: 'ago', days: diff, label: hi ? `${-diff} दिन पहले` : `${-diff} days ago` };
  return null;
}

/** Values for <input type="date"> and <input type="time"> (IST wall-clock). */
export const toDateInput = (d: Date) => dayKey(d);
export const toTimeInput = (d: Date) => `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
/** The instant for a date and time typed in IST (all-day events start at IST midnight). */
export function fromInputs(date: string, time: string, allDay: boolean): Date {
  return new Date(`${date}T${allDay ? '00:00' : time}:00+05:30`);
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
