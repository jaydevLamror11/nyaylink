'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, X } from 'lucide-react';
import type { CalendarEvent, CalendarEventInput, EventStatus, EventType, Role } from '@/lib/api';
import { CONSULTATION_MODES } from '@/lib/constants/practice-areas';
import { formatDuration, fromInputs, toDateInput, toTimeInput, toWall } from '@/lib/calendar/dates';
import { useLocale, useT } from '@/lib/i18n/locale';
import { buttonClass, fieldCls } from '@/components/primitives/styles';
import { Modal } from '@/components/primitives/Modal';
import { DURATION_OPTIONS, EVENT_TYPES, STATUS_LABEL } from '@/lib/calendar/event-meta';
import { chipClass } from '@/components/primitives/styles';

const field = fieldCls;

interface FormState {
  type: EventType;
  title: string;
  date: string;
  time: string;
  durationMin: number;
  allDay: boolean;
  withName: string;
  mode: string;
  location: string;
  notes: string;
  status: EventStatus;
}

function initialState(event: CalendarEvent | null, defaultDay: Date): FormState {
  if (event) {
    const s = toWall(new Date(event.start));
    return {
      type: event.type,
      title: event.title,
      date: toDateInput(s),
      time: event.allDay ? '10:00' : toTimeInput(s),
      durationMin: event.durationMin || 30,
      allDay: event.allDay,
      withName: event.withName ?? '',
      mode: event.mode ?? '',
      location: event.location ?? '',
      notes: event.notes ?? '',
      status: event.status,
    };
  }
  return {
    type: 'consultation',
    title: '',
    date: toDateInput(defaultDay),
    time: '10:00',
    durationMin: 30,
    allDay: false,
    withName: '',
    mode: '',
    location: '',
    notes: '',
    status: 'scheduled',
  };
}

interface EventDialogProps {
  role: Role;
  /** null = create a new event. */
  event: CalendarEvent | null;
  defaultDay: Date;
  onClose: () => void;
  onSave: (input: CalendarEventInput, id?: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function EventDialog({ role, event, defaultDay, onClose, onSave, onDelete }: EventDialogProps) {
  const uid = useId();
  const t = useT();
  const { locale } = useLocale();
  const [form, setForm] = useState<FormState>(() => initialState(event, defaultDay));
  const [errors, setErrors] = useState<{ title?: string; date?: string }>({});
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const changeType = (type: EventType) =>
    setForm((f) => ({
      ...f,
      type,
      allDay: type === 'deadline' ? true : f.type === 'deadline' ? false : f.allDay,
    }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!form.title.trim()) next.title = 'Give this event a title.';
    if (!form.date || Number.isNaN(fromInputs(form.date, form.time, form.allDay).getTime())) next.date = 'Choose a valid date.';
    setErrors(next);
    if (Object.keys(next).length) return;

    const input: CalendarEventInput = {
      type: form.type,
      title: form.title.trim().slice(0, 120),
      start: fromInputs(form.date, form.time, form.allDay).toISOString(),
      durationMin: form.allDay ? 0 : form.durationMin,
      allDay: form.allDay,
      withName: form.withName.trim() || undefined,
      mode: form.type === 'consultation' && form.mode ? form.mode : undefined,
      location: form.location.trim() || undefined,
      notes: form.notes.trim() || undefined,
      status: form.status,
      sample: event?.sample,
    };
    setBusy(true);
    try {
      await onSave(input, event?.id);
    } finally {
      setBusy(false);
    }
  };

  const withLabel = role === 'advocate' ? 'Client (optional)' : 'Advocate (optional)';
  return (
    <Modal title={event ? t('Edit event') : t('Add event')} onClose={onClose}>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <form onSubmit={submit} noValidate className="space-y-5 px-6 py-5">
          <fieldset>
            <legend className="mb-2 text-caption text-muted">{t('Type')}</legend>
            <div className="grid grid-cols-2 gap-2">
              {EVENT_TYPES.map((et) => {
                const active = form.type === et.id;
                return (
                  <button
                    key={et.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => changeType(et.id)}
                    className={`flex h-12 items-center gap-2 rounded-control border px-3 text-left text-small sm:h-10 transition-colors ${
                      active
                        ? 'border-bronze bg-bronze/10 text-ink'
                        : 'border-line text-muted hover:text-ink'
                    }`}
                  >
                    <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: et.color }} />
                    {t(et.label)}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <Labelled id={`${uid}-name`} label="Title" error={errors.title}>
            <input
              ref={titleRef}
              data-autofocus
              id={`${uid}-name`}
              value={form.title}
              maxLength={120}
              onChange={(e) => set('title', e.target.value)}
              aria-invalid={!!errors.title}
              placeholder={form.type === 'hearing' ? t('e.g. Civil Suit 214/2026: arguments') : t('e.g. Tenancy deposit dispute')}
              className={`${field} ${errors.title ? '!border-danger' : ''}`}
            />
          </Labelled>

          <div className="grid grid-cols-2 gap-3">
            <Labelled id={`${uid}-date`} label="Date" error={errors.date}>
              <input
                id={`${uid}-date`}
                type="date"
                value={form.date}
                onChange={(e) => set('date', e.target.value)}
                aria-invalid={!!errors.date}
                className={`${field} ${errors.date ? '!border-danger' : ''}`}
              />
            </Labelled>
            <Labelled id={`${uid}-time`} label="Time">
              <input
                id={`${uid}-time`}
                type="time"
                value={form.time}
                disabled={form.allDay}
                onChange={(e) => set('time', e.target.value)}
                className={`${field} disabled:opacity-40`}
              />
            </Labelled>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex cursor-pointer items-center gap-2.5 text-small text-ink">
              <input
                type="checkbox"
                checked={form.allDay}
                onChange={(e) => set('allDay', e.target.checked)}
                className="h-5 w-5 accent-bronze"
              />
              {t('All day')}
            </label>
            {!form.allDay && (
              <div className="flex items-center gap-2">
                <label htmlFor={`${uid}-dur`} className="text-caption text-muted">
                  {t('Length')}
                </label>
                <div className="relative">
                  <select
                    id={`${uid}-dur`}
                    value={form.durationMin}
                    onChange={(e) => set('durationMin', Number(e.target.value))}
                    className={`${field} w-[120px] appearance-none pr-8`}
                  >
                    {DURATION_OPTIONS.map((d) => (
                      <option key={d} value={d}>
                        {formatDuration(d, locale)}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
                </div>
              </div>
            )}
          </div>

          <Labelled id={`${uid}-with`} label={withLabel}>
            <input
              id={`${uid}-with`}
              value={form.withName}
              maxLength={80}
              onChange={(e) => set('withName', e.target.value)}
              className={field}
            />
          </Labelled>

          {form.type === 'consultation' && (
            <fieldset>
              <legend className="mb-2 text-caption text-muted">{t('Mode')}</legend>
              <div className="flex flex-wrap gap-2">
                {CONSULTATION_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={form.mode === m.id}
                    onClick={() => set('mode', form.mode === m.id ? '' : m.id)}
                    className={chipClass(form.mode === m.id)}
                  >
                    {t(m.label)}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <Labelled id={`${uid}-loc`} label="Location or meeting link (optional)">
            <input
              id={`${uid}-loc`}
              value={form.location}
              maxLength={160}
              onChange={(e) => set('location', e.target.value)}
              className={field}
            />
          </Labelled>

          <Labelled id={`${uid}-notes`} label="Notes (optional)">
            <textarea
              id={`${uid}-notes`}
              value={form.notes}
              maxLength={500}
              rows={3}
              onChange={(e) => set('notes', e.target.value)}
              className={`${field} h-auto resize-none py-2.5`}
            />
          </Labelled>

          {event && (
            <Labelled id={`${uid}-status`} label="Status">
              <div className="relative">
                <select
                  id={`${uid}-status`}
                  value={form.status}
                  onChange={(e) => set('status', e.target.value as EventStatus)}
                  className={`${field} appearance-none pr-8`}
                >
                  {(Object.keys(STATUS_LABEL) as EventStatus[]).map((s) => (
                    <option key={s} value={s}>
                      {t(STATUS_LABEL[s])}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
              </div>
            </Labelled>
          )}

          <div className="sticky bottom-0 -mx-6 -mb-5 flex flex-col-reverse gap-3 border-t border-line-soft bg-raised px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 sm:static sm:mx-0 sm:mb-0 sm:flex-row sm:items-center sm:justify-between sm:px-0 sm:pb-0 sm:pt-5">
            {event ? (
              confirmDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await onDelete(event.id);
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className={buttonClass({ variant: 'danger', size: 'md' })}
                  >
                    {t('Delete event')}
                  </button>
                  <button type="button" onClick={() => setConfirmDelete(false)} className={buttonClass({ variant: 'quiet', size: 'md' })}>
                    {t('Keep')}
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => setConfirmDelete(true)} className="min-h-11 rounded-control px-1 text-left text-small text-danger-deep hover:underline">
                  {t('Delete event')}
                </button>
              )
            ) : (
              <span />
            )}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className={buttonClass({ variant: 'secondary', size: 'lg', className: 'flex-1 sm:flex-none' })}
              >
                {t('Cancel')}
              </button>
              <button
                type="submit"
                disabled={busy}
                className={buttonClass({ size: 'lg', className: 'flex-1 sm:flex-none' })}
              >
                {busy ? t('Saving') : event ? t('Save changes') : t('Add event')}
              </button>
            </div>
          </div>
        </form>
      </div>
    </Modal>
  );
}

function Labelled({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  const t = useT();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-caption text-muted">
        {t(label)}
      </label>
      {children}
      {error && (
        <p role="alert" className="mt-1.5 text-caption text-danger-deep">
          {t(error)}
        </p>
      )}
    </div>
  );
}
