import type { EventStatus, EventType } from '@/lib/api/types';

export const EVENT_TYPES: { id: EventType; label: string; plural: string; color: string }[] = [
  { id: 'consultation', label: 'Consultation', plural: 'Consultations', color: '#8F6A2A' },
  { id: 'hearing', label: 'Court hearing', plural: 'Hearings', color: '#3F63B5' },
  { id: 'deadline', label: 'Deadline', plural: 'Deadlines', color: '#B4452B' },
  { id: 'reminder', label: 'Reminder', plural: 'Reminders', color: '#2F7A55' },
];

export const eventTypeMeta = (id: EventType) => EVENT_TYPES.find((t) => t.id === id) ?? EVENT_TYPES[3];

export const STATUS_LABEL: Record<EventStatus, string> = {
  scheduled: 'Scheduled',
  completed: 'Done',
  cancelled: 'Cancelled',
};

export const DURATION_OPTIONS = [15, 30, 45, 60, 90, 120, 180];
