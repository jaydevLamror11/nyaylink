import { api, type SlotDays } from '@/lib/api';

/**
 * Short-lived client cache for bookable times, so flipping between days (or back to a profile) does not refetch.
 * Slots change whenever someone books, so entries live 15 seconds, and a "slot taken" answer clears them.
 */
const TTL_MS = 15_000;

interface Entry<T> {
  at: number;
  value?: T;
  pending?: Promise<T>;
}

const days = new Map<string, Entry<SlotDays>>();
const slots = new Map<string, Entry<string[]>>();

function memo<T>(store: Map<string, Entry<T>>, key: string, load: () => Promise<T>): Promise<T> {
  const hit = store.get(key);
  if (hit?.pending) return hit.pending;
  if (hit?.value !== undefined && Date.now() - hit.at < TTL_MS) return Promise.resolve(hit.value);
  const pending = load().then(
    (value) => {
      store.set(key, { at: Date.now(), value });
      return value;
    },
    (err) => {
      store.delete(key);
      throw err;
    },
  );
  store.set(key, { at: hit?.at ?? 0, pending });
  return pending;
}

const slotKey = (lawyerId: string, date: string) => `${lawyerId}:${date}`;

/** The 14-day overview. Also primes the cache for the first open day, so selecting it costs no request. */
export function getSlotDays(lawyerId: string): Promise<SlotDays> {
  return memo(days, lawyerId, async () => {
    const out = await api.getSlotDays(lawyerId);
    const first = out.days.find((d) => d.count > 0);
    if (first) slots.set(slotKey(lawyerId, first.date), { at: Date.now(), value: out.firstSlots });
    return out;
  });
}

export function getSlots(lawyerId: string, date: string): Promise<string[]> {
  return memo(slots, slotKey(lawyerId, date), () => api.getSlots(lawyerId, date));
}

/** Forget everything cached for one advocate (after a booking was refused because the time was taken). */
export function forgetSlots(lawyerId: string): void {
  days.delete(lawyerId);
  for (const key of [...slots.keys()]) if (key.startsWith(`${lawyerId}:`)) slots.delete(key);
}
