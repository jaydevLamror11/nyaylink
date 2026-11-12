'use client';

import Link from 'next/link';
import { Video } from 'lucide-react';
import { CONSULTATION_MODES } from '@/lib/constants/practice-areas';
import type { BookingMarker, CalendarItem } from '@/lib/calendar/bookings';
import { eventStart, formatDuration, formatShortDay } from '@/lib/calendar/dates';
import { istTime } from '@/lib/booking/ist';
import { useLocale, useT } from '@/lib/i18n/locale';
import { BookingStatusBadge } from '@/components/booking/BookingStatusBadge';

interface Props {
  item: CalendarItem & { booking: BookingMarker };
  showDate?: boolean;
  onComplete: (bookingId: string) => void;
  completing: boolean;
}

/** A client booking on the advocate's calendar. It opens the lead; the only action is "Mark completed". */
export function BookingRow({ item, showDate, onComplete, completing }: Props) {
  const t = useT();
  const { locale } = useLocale();
  const b = item.booking;
  const start = eventStart(item);
  const mode = item.mode ? t(CONSULTATION_MODES.find((m) => m.id === item.mode)?.label ?? item.mode) : null;
  const canComplete = b.status === 'confirmed' && b.past;
  const outline = b.status === 'requested';
  const muted = b.status === 'completed';

  const body = (
    <>
      <span className="w-[84px] shrink-0 text-left sm:w-[92px]">
        {showDate && <span className="block text-caption text-muted">{formatShortDay(start, locale)}</span>}
        <span className="block text-small font-medium text-ink">{istTime(start.toISOString(), locale)} IST</span>
        <span className="block text-caption text-muted">{formatDuration(item.durationMin, locale)}</span>
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className={`text-small font-medium ${muted ? 'text-ink-soft' : 'text-ink'}`}>
            {item.withName ? t('Consultation with {name}', { name: item.withName }) : t('Consultation request')}
          </span>
          <BookingStatusBadge status={b.status} />
        </span>
        <span className="mt-1 flex items-center gap-1 text-caption text-muted">
          {item.mode === 'video' && <Video className="h-3 w-3" aria-hidden />}
          {mode}
        </span>
      </span>
    </>
  );

  return (
    <div
      className={`flex flex-wrap items-center gap-3 rounded-control border p-3.5 ${
        outline ? 'border-bronze bg-transparent' : muted ? 'border-line bg-sunk' : 'border-bronze bg-bronze/10'
      }`}
    >
      {b.leadId ? (
        <Link href={`/dashboard?lead=${encodeURIComponent(b.leadId)}`} className="flex min-w-0 flex-1 items-start gap-3 rounded-control">
          {body}
        </Link>
      ) : (
        <div className="flex min-w-0 flex-1 items-start gap-3">{body}</div>
      )}
      {canComplete && (
        <button
          type="button"
          disabled={completing}
          onClick={() => onComplete(b.id)}
          className="h-10 rounded-control border border-bronze px-3.5 text-caption text-bronze-deep transition-colors hover:bg-bronze hover:text-on-accent disabled:opacity-50"
        >
          {t('Mark completed')}
        </button>
      )}
    </div>
  );
}
