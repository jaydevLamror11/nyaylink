import type { Locale } from '@/lib/i18n/translate';

/** Consultations are always shown in Indian Standard Time, whatever the visitor's device says. */
const TZ = 'Asia/Kolkata';
const tag = (l: Locale) => (l === 'hi' ? 'hi-IN' : 'en-IN');

const cache = new Map<string, Intl.DateTimeFormat>();
function fmt(l: Locale, key: string, opts: Intl.DateTimeFormatOptions) {
  const id = `${l}:${key}`;
  let f = cache.get(id);
  if (!f) {
    f = new Intl.DateTimeFormat(tag(l), { timeZone: TZ, ...opts });
    cache.set(id, f);
  }
  return f;
}

/** `YYYY-MM-DD` of an instant, in IST. */
export const istDayKey = (d: Date): string => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d);

/** Today and the following days as IST day keys (the backend books from today up to 14 days ahead). */
export function nextDays(count = 14, now: Date = new Date()): string[] {
  const [y, m, d] = istDayKey(now).split('-').map(Number);
  return Array.from({ length: count }, (_, i) => new Date(Date.UTC(y, m - 1, d + i)).toISOString().slice(0, 10));
}

const noon = (key: string) => new Date(`${key}T12:00:00+05:30`);

export const dayParts = (key: string, l: Locale) => ({
  weekday: fmt(l, 'wd', { weekday: 'short' }).format(noon(key)),
  day: fmt(l, 'd', { day: 'numeric' }).format(noon(key)),
  month: fmt(l, 'mo', { month: 'short' }).format(noon(key)),
});

export const istTime = (iso: string, l: Locale) =>
  fmt(l, 'time', { hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(iso)).toLowerCase();

export const istDate = (iso: string, l: Locale) =>
  fmt(l, 'date', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));

export const istDateTime = (iso: string, l: Locale) => `${istDate(iso, l)}, ${istTime(iso, l)} IST`;
