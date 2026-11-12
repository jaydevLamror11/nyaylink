import type { AdvocateBooking, CalendarEvent } from '@/lib/api/types';
import { addDays, dayKey, startOfDay } from './dates';

/** A booking shown on the advocate's calendar. Read-only: it is changed from the request, not the calendar. */
export interface BookingMarker {
  id: string;
  status: string;
  leadId?: string;
  /** The slot has ended, so a confirmed booking can be marked completed. */
  past: boolean;
}
export type CalendarItem = CalendarEvent & { booking?: BookingMarker };

/** The Monday on or before a date, as a day key (an IST wall date; what GET /bookings?weekStart= expects). */
export const mondayKey = (d: Date) => dayKey(addDays(startOfDay(d), -((d.getUTCDay() + 6) % 7)));

/** The distinct Mondays that cover the given dates. */
export const weekKeysFor = (dates: Date[]): string[] => Array.from(new Set(dates.map(mondayKey)));

export function bookingToItem(b: AdvocateBooking, now: number = Date.now()): CalendarItem {
  const start = new Date(b.slotStart).getTime();
  const end = new Date(b.slotEnd).getTime();
  return {
    id: `booking:${b.id}`,
    type: 'consultation',
    title: 'Consultation',
    start: b.slotStart,
    durationMin: Math.max(15, Math.round((end - start) / 60000)),
    allDay: false,
    withName: b.citizenName,
    mode: b.mode,
    status: b.status === 'completed' ? 'completed' : 'scheduled',
    createdAt: b.slotStart,
    booking: { id: b.id, status: b.status, leadId: b.leadId, past: end < now },
  };
}

export const isBookingItem = (e: CalendarEvent): e is CalendarItem & { booking: BookingMarker } => !!(e as CalendarItem).booking;
