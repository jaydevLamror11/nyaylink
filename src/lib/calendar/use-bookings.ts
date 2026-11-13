'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, type AdvocateBooking } from '@/lib/api';
import { bookingToItem, type CalendarItem } from './bookings';

/** Bookings for the advocate's weeks on screen. Each week is fetched once and kept until `reload`. */
export function useBookings(enabled: boolean, weekKeys: string[]) {
  const [byWeek, setByWeek] = useState<Record<string, AdvocateBooking[]>>({});
  const [failed, setFailed] = useState(false);
  const asked = useRef(new Set<string>());
  const wanted = weekKeys.join(',');

  useEffect(() => {
    if (!enabled) return;
    for (const key of wanted.split(',').filter(Boolean)) {
      if (asked.current.has(key)) continue;
      asked.current.add(key);
      api
        .listWeekBookings(key)
        .then((list) => setByWeek((prev) => ({ ...prev, [key]: list })))
        .catch(() => {
          asked.current.delete(key);
          setFailed(true);
        });
    }
  }, [enabled, wanted]);

  const items: CalendarItem[] = useMemo(() => Object.values(byWeek).flat().map((b) => bookingToItem(b)), [byWeek]);

  const reload = useCallback(() => {
    asked.current.clear();
    setByWeek({});
    setFailed(false);
  }, []);

  const complete = useCallback(async (bookingId: string) => {
    const done = await api.completeBooking(bookingId);
    setByWeek((prev) => {
      const next: Record<string, AdvocateBooking[]> = {};
      for (const [k, list] of Object.entries(prev)) next[k] = list.map((b) => (b.id === bookingId ? { ...b, status: done.status } : b));
      return next;
    });
  }, []);

  return { items, failed, reload, complete };
}
