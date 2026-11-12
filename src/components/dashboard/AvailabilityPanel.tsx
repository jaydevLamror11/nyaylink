'use client';

import { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { api, type AvailabilityRule } from '@/lib/api';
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

/** The weekly hours clients can book. Slots are 30 minutes; existing bookings are not touched. */
export function AvailabilityPanel() {
  const t = useT();
  const errorText = useErrorText();
  const [rules, setRules] = useState<AvailabilityRule[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);

  useEffect(() => {
    api.getAvailability().then(setRules).catch(() => setRules([]));
  }, []);

  const edit = (i: number, patch: Partial<AvailabilityRule>) => {
    setMessage(null);
    setRules((prev) => (prev ?? []).map((r, j) => (j === i ? { ...r, ...patch } : r)));
  };

  const save = async () => {
    setSaving(true);
    setMessage(null);
    try {
      setRules(await api.setAvailability(rules ?? []));
      setMessage({ tone: 'success', text: t('Availability saved.') });
    } catch (e) {
      setMessage({ tone: 'danger', text: errorText(e, t('Something went wrong. Please try again.')) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className={`${panelCls} p-5 sm:p-6`} aria-labelledby="avail-h">
      <h2 id="avail-h" className="font-display text-h3 font-medium">{t('Weekly availability')}</h2>
      {rules === null ? (
        <Skeleton className="mt-5 h-32 w-full" />
      ) : (
        <div className="mt-4 space-y-3">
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
          <Button size="md" disabled={saving} onClick={save}>{saving ? t('Saving') : t('Save availability')}</Button>
        </div>
      )}
    </section>
  );
}
