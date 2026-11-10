import type { EventStatus, EventType } from '@/lib/api/types';
import { N } from '@/lib/i18n/translate';

export const EVENT_TYPES: { id: EventType; label: string; plural: string; color: string }[] = [
  { id: 'consultation', label: N('Consultation'), plural: N('Consultations'), color: '#8F6A2A' },
  { id: 'hearing', label: N('Court hearing'), plural: N('Hearings'), color: '#3F63B5' },
  { id: 'deadline', label: N('Deadline'), plural: N('Deadlines'), color: '#B4452B' },
  { id: 'reminder', label: N('Reminder'), plural: N('Reminders'), color: '#2F7A55' },
];

export const eventTypeMeta = (id: EventType) => EVENT_TYPES.find((t) => t.id === id) ?? EVENT_TYPES[3];

export const STATUS_LABEL: Record<EventStatus, string> = {
  scheduled: N('Scheduled'),
  completed: N('Done'),
  cancelled: N('Cancelled'),
};

export const DURATION_OPTIONS = [15, 30, 45, 60, 90, 120, 180];
