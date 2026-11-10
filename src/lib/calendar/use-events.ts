'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, type CalendarEvent, type CalendarEventInput } from '@/lib/api';

export function useEvents() {
  const [events, setEvents] = useState<CalendarEvent[] | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(() => {
    setError(false);
    api
      .listEvents()
      .then(setEvents)
      .catch(() => setError(true));
  }, []);

  useEffect(load, [load]);

  const add = useCallback(async (input: CalendarEventInput) => {
    const created = await api.createEvent(input);
    setEvents((prev) => [...(prev ?? []), created]);
    return created;
  }, []);

  const addMany = useCallback(async (inputs: CalendarEventInput[]) => {
    const created = await api.createEvents(inputs);
    setEvents((prev) => [...(prev ?? []), ...created]);
    return created;
  }, []);

  const update = useCallback(async (id: string, patch: Partial<CalendarEventInput>) => {
    const updated = await api.updateEvent(id, patch);
    setEvents((prev) => (prev ?? []).map((e) => (e.id === id ? updated : e)));
    return updated;
  }, []);

  const remove = useCallback(async (id: string) => {
    await api.deleteEvent(id);
    setEvents((prev) => (prev ?? []).filter((e) => e.id !== id));
  }, []);

  return { events, error, reload: load, add, addMany, update, remove };
}
