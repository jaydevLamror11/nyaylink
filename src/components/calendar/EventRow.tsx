'use client';

import { Check, MapPin, Pencil, Video } from 'lucide-react';
import type { CalendarEvent } from '@/lib/api';
import { CONSULTATION_MODES } from '@/lib/constants/practice-areas';
import { eventEnd, eventStart, formatDuration, formatShortDay, formatTime } from '@/lib/calendar/dates';
import { eventTypeMeta, STATUS_LABEL } from '@/lib/calendar/event-meta';
import { useLocale, useT } from '@/lib/i18n/locale';

interface EventRowProps {
  event: CalendarEvent;
  /** Show the date next to the time (used in lists that span several days). */
  showDate?: boolean;
  onEdit?: (e: CalendarEvent) => void;
  onToggleDone?: (e: CalendarEvent) => void;
}

export function EventRow({ event, showDate, onEdit, onToggleDone }: EventRowProps) {
  const t = useT();
  const { locale } = useLocale();
  // Sample events are stored in English; the user's own entries are shown exactly as typed.
  const tx = (s: string) => (event.sample ? t.opt(s) : s);
  const meta = eventTypeMeta(event.type);
  const start = eventStart(event);
  const done = event.status === 'completed';
  const cancelled = event.status === 'cancelled';
  const needsUpdate = event.status === 'scheduled' && eventEnd(event).getTime() < Date.now();
  const modeLabel = event.mode ? t(CONSULTATION_MODES.find((m) => m.id === event.mode)?.label ?? event.mode) : null;
  const details = [event.withName ? tx(event.withName) : null, modeLabel, event.location ? tx(event.location) : null].filter(Boolean);

  const body = (
    <>
      <span className="w-[64px] shrink-0 text-left sm:w-[70px]">
        {showDate && <span className="block text-[12px] text-[#6A6154]">{formatShortDay(start, locale)}</span>}
        <span className="block text-[13.5px] font-medium text-[#1F1A12]">
          {event.allDay ? t('All day') : formatTime(start, locale)}
        </span>
        {!event.allDay && event.durationMin > 0 && (
          <span className="block text-[11.5px] text-[#6A6154]">{formatDuration(event.durationMin, locale)}</span>
        )}
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span
            className={`text-[14.5px] font-medium leading-snug ${
              cancelled ? 'text-[#6A6154] line-through' : done ? 'text-[#1F1A12]/70' : 'text-[#1F1A12]'
            }`}
          >
            {tx(event.title)}
          </span>
          {event.sample && (
            <span className="rounded border border-[rgba(31,26,18,0.16)] px-1.5 py-px text-[10.5px] uppercase tracking-wider text-[#6A6154]">
              {t('Sample')}
            </span>
          )}
          {(done || cancelled) && (
            <span className="rounded-full bg-[rgba(31,26,18,0.07)] px-2 py-px text-[11px] text-[#6A6154]">
              {t(STATUS_LABEL[event.status])}
            </span>
          )}
          {needsUpdate && (
            <span className="rounded-full bg-[rgba(180,69,43,0.14)] px-2 py-px text-[11px] text-[#A33F27]">
              {t('Past: mark done or cancel')}
            </span>
          )}
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12.5px] text-[#6A6154]">
          <span style={{ color: meta.color }}>{t(meta.label)}</span>
          {details.map((d, i) => (
            <span key={i} className="inline-flex items-center gap-1">
              {d === (event.location ? tx(event.location) : undefined) ? (
                <MapPin className="h-3 w-3" aria-hidden />
              ) : d === modeLabel && event.mode === 'video' ? (
                <Video className="h-3 w-3" aria-hidden />
              ) : null}
              {d}
            </span>
          ))}
        </span>
      </span>
    </>
  );

  return (
    <div className="group flex items-stretch gap-3 rounded-lg border border-[rgba(31,26,18,0.12)] bg-[#F4EEE2] p-3.5 transition-colors hover:border-[rgba(143,106,42,0.4)]">
      <span aria-hidden className="w-1 shrink-0 rounded-full" style={{ backgroundColor: meta.color, opacity: cancelled || done ? 0.35 : 1 }} />
      {onToggleDone && (
        <button
          type="button"
          onClick={() => onToggleDone(event)}
          disabled={cancelled}
          aria-label={done ? t('Mark "{title}" as scheduled', { title: tx(event.title) }) : t('Mark "{title}" as done', { title: tx(event.title) })}
          aria-pressed={done}
          className={`relative mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors before:absolute before:-inset-3 before:content-[''] disabled:opacity-30 ${
            done
              ? 'border-[#8F6A2A] bg-[#8F6A2A] text-[#FFFDF8]'
              : 'border-[rgba(31,26,18,0.3)] text-transparent hover:border-[#8F6A2A] hover:text-[#8F6A2A]'
          }`}
        >
          <Check className="h-3.5 w-3.5" aria-hidden />
        </button>
      )}
      {onEdit ? (
        <button
          type="button"
          onClick={() => onEdit(event)}
          aria-label={t('Edit {title}', { title: tx(event.title) })}
          className="flex min-w-0 flex-1 items-start gap-3 rounded-md text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#8F6A2A]"
        >
          {body}
          <Pencil className="mt-1 hidden h-3.5 w-3.5 shrink-0 text-[#6A6154] opacity-0 transition-opacity group-hover:opacity-100 sm:block" aria-hidden />
        </button>
      ) : (
        <div className="flex min-w-0 flex-1 items-start gap-3">{body}</div>
      )}
    </div>
  );
}
