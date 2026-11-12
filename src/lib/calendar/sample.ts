import type { CalendarEventInput, Role } from '@/lib/api/types';
import { addDays, fromWall, nowWall, startOfDay } from './dates';

function at(offsetDays: number, hour: number, minute = 0): string {
  const d = addDays(startOfDay(nowWall()), offsetDays);
  d.setUTCHours(hour, minute, 0, 0); // IST wall-clock
  return fromWall(d).toISOString();
}
const allDay = (offsetDays: number) => fromWall(addDays(startOfDay(nowWall()), offsetDays)).toISOString();

type Seed = Omit<CalendarEventInput, 'status' | 'sample'> & { status?: CalendarEventInput['status'] };
const done = (s: Seed): CalendarEventInput => ({ status: 'scheduled', ...s, sample: true });

/** Illustrative schedule relative to today, tagged `sample` so it is never mistaken for real bookings. */
export function sampleEvents(role: Role): CalendarEventInput[] {
  if (role === 'advocate') {
    return [
      done({ type: 'consultation', title: 'Tenancy deposit dispute', start: at(0, 16), durationMin: 30, allDay: false, withName: 'Asha Verma', mode: 'video' }),
      done({ type: 'hearing', title: 'Civil Suit 214/2026: arguments', start: at(1, 11), durationMin: 90, allDay: false, location: 'District Court, Saket, Court 4' }),
      done({ type: 'consultation', title: 'Consumer complaint: refund refused', start: at(2, 14, 30), durationMin: 45, allDay: false, withName: 'Imran Qureshi', mode: 'phone' }),
      done({ type: 'deadline', title: 'File written statement', start: allDay(4), durationMin: 0, allDay: true, notes: 'Civil Suit 214/2026' }),
      done({ type: 'consultation', title: 'Property title check', start: at(6, 10), durationMin: 60, allDay: false, withName: 'Lakshmi Narayanan', mode: 'in_person', location: 'Chamber' }),
      done({ type: 'hearing', title: 'Bail application', start: at(9, 10, 30), durationMin: 60, allDay: false, location: 'Sessions Court' }),
      done({ type: 'reminder', title: 'Renew certificate of practice', start: allDay(12), durationMin: 0, allDay: true }),
      done({ type: 'consultation', title: 'Family settlement advice', start: at(-2, 12), durationMin: 45, allDay: false, withName: 'Rohit Mehra', mode: 'video', status: 'completed' }),
      done({ type: 'hearing', title: 'Maintenance petition: first hearing', start: at(-5, 11), durationMin: 60, allDay: false, location: 'Family Court', status: 'completed' }),
    ];
  }
  return [
    done({ type: 'consultation', title: 'Rent deposit not returned', start: at(1, 11), durationMin: 30, allDay: false, withName: 'Adv. Ananya Sharma', mode: 'video' }),
    done({ type: 'deadline', title: 'Upload rent agreement and deposit receipt', start: allDay(3), durationMin: 0, allDay: true }),
    done({ type: 'reminder', title: 'Write down questions for the advocate', start: at(0, 18), durationMin: 15, allDay: false }),
    done({ type: 'hearing', title: 'Consumer forum hearing', start: at(8, 10, 30), durationMin: 60, allDay: false, location: 'District Consumer Commission' }),
    done({ type: 'consultation', title: 'Follow-up on notice reply', start: at(-3, 15), durationMin: 30, allDay: false, withName: 'Adv. Farzana Begum', mode: 'phone', status: 'completed' }),
  ];
}
