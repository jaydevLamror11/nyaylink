'use client';

import { useEffect, useRef, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { api, ApiError, type AvailabilityRule } from '@/lib/api';
import { useT } from '@/lib/i18n/locale';
import { Button } from '@/components/primitives/Button';
import { Notice } from '@/components/primitives/Notice';
import { Skeleton } from '@/components/primitives/Skeleton';
import { fieldCls, panelCls } from '@/components/primitives/styles';
import { useErrorText } from '@/lib/i18n/use-error-text';

// Monday first. weekday: 0 = Sunday .. 6 = Saturday (the API's numbering).
const DAYS: { weekday: number; label: string }[] = [
  { weekday: 1, label: 'Monday' }, { weekday: 2, label: 'Tuesday' }, { weekday: 3, label: 'Wednesday' },
  { weekday: 4, label: 'Thursday' }, { weekday: 5, label: 'Friday' }, { weekday: 6, label: 'Saturday' }, { weekday: 0, label: 'Sunday' },
];
const TIMES = Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);

/** Most advocates take consultations on weekdays, before and after court hours. */
const PRESET: AvailabilityRule[] = [1, 2, 3, 4, 5].flatMap((weekday) => [
  { weekday, startTime: '10:00', endTime: '13:00' },
  { weekday, startTime: '16:00', endTime: '19:00' },
]);

/**
 * The weekly hours clients can book. Slots are 30 minutes; existing bookings are not touched.
 * `saved` is the last confirmed schedule (owned by the dashboard, which also uses it to prompt for hours);
 * the editor works on its own draft. A save shows a spinner until the server answers; the schedule counts as saved
 * only then. If it fails the draft stays in the form and the message says so.
 */
export function AvailabilityPanel({
  saved,
  onSavedChange,
}: {
  saved: AvailabilityRule[] | null;
  onSavedChange: (rules: AvailabilityRule[]) => void;
}) {
  const t = useT();
  const errorText = useErrorText();
  const [rules, setRules] = useState<AvailabilityRule[] | null>(null);
  const [saving, setSaving] = useState(false);
  const inFlight = useRef(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const seeded = useRef(false);

  useEffect(() => {
    if (saved && !seeded.current) {
      seeded.current = true;
      setRules(saved);
    }
  }, [saved]);

  const applyPreset = () => {
    setRules(PRESET.map((r) => ({ ...r })));
    setMessage({ tone: 'success', text: t('Preset applied. Change any hours you like, then save.') });
  };

  const edit = (i: number, patch: Partial<AvailabilityRule>) => {
    setMessage(null);
    setRules((prev) => (prev ?? []).map((r, j) => (j === i ? { ...r, ...patch } : r)));
  };

  const save = async () => {
    if (inFlight.current) return; // one save at a time; the button is disabled as well
    inFlight.current = true;
    setSaving(true);
    setMessage(null);
    try {
      const confirmed = await api.setAvailability(rules ?? []);
      // Only now, with the server's answer, does the schedule count as saved. PUT replaces the whole week, so
      // saving the same hours twice has the same result as saving them once.
      onSavedChange(confirmed);
      setMessage({ tone: 'success', text: t('Availability saved.') });
    } catch (e) {
      // The edits stay in the form so nothing has to be typed again.
      const unreachable = e instanceof ApiError && (e.code === 'timeout' || e.code === 'network_error');
      setMessage({
        tone: 'danger',
        text: unreachable
          ? t("Couldn't save. The server may be waking up. Try again.")
          : errorText(e, t('Something went wrong. Please try again.')),
      });
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  };

  return (
    <section id="availability" className={`${panelCls} scroll-mt-24 p-5 sm:p-6`} aria-labelledby="avail-h">
      <h2 id="avail-h" className="font-display text-h3 font-medium">{t('Weekly availability')}</h2>
      {rules === null ? (
        <Skeleton className="mt-5 h-[28rem] w-full" />
      ) : (
        <div className="mt-4 space-y-3">
          <div className="rounded-control border border-dashed border-line-strong p-3">
            <Button type="button" variant="secondary" size="sm" onClick={applyPreset}>
              {t('Weekdays 10:00–13:00 & 16:00–19:00')}
            </Button>
            <p className="mt-2 text-caption text-muted">{t('Fills in these hours for Monday to Friday. You can change them before saving.')}</p>
          </div>
          {DAYS.map((d) => {
            const mine = rules.map((r, i) => ({ r, i })).filter(({ r }) => r.weekday === d.weekday);
            return (
              <div key={d.weekday} className="border-b border-line-soft pb-3 last:border-0">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-small font-medium">{t(d.label)}</span>
                  <button
                    type="button"
                    onClick={() => setRules([...rules, { weekday: d.weekday, startTime: '10:00', endTime: '13:00' }])}
                    className="inline-flex min-h-11 items-center gap-1 text-caption text-bronze-deep"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden />
                    {t('Add hours')}
                  </button>
                </div>
                {mine.length === 0 && <p className="text-caption text-muted">{t('Not available')}</p>}
                {mine.map(({ r, i }) => (
                  <div key={i} className="mt-1 flex items-center gap-2">
                    <select aria-label={t('From')} className={`${fieldCls} !h-11`} value={r.startTime} onChange={(e) => edit(i, { startTime: e.target.value })}>
                      {TIMES.slice(0, 47).map((x) => <option key={x}>{x}</option>)}
                    </select>
                    <span aria-hidden className="text-muted">–</span>
                    <select aria-label={t('To')} className={`${fieldCls} !h-11`} value={r.endTime} onChange={(e) => edit(i, { endTime: e.target.value })}>
                      {TIMES.slice(1).map((x) => <option key={x}>{x}</option>)}
                    </select>
                    <button
                      type="button"
                      aria-label={t('Remove these hours')}
                      onClick={() => { setMessage(null); setRules(rules.filter((_, j) => j !== i)); }}
                      className="flex h-11 w-11 shrink-0 items-center justify-center text-muted hover:text-ink"
                    >
                      <X className="h-4 w-4" aria-hidden />
                    </button>
                  </div>
                ))}
              </div>
            );
          })}
          {message && <Notice tone={message.tone}>{message.text}</Notice>}
          <Button size="md" loading={saving} loadingText={t('Saving')} onClick={save}>{t('Save availability')}</Button>
        </div>
      )}
    </section>
  );
}
