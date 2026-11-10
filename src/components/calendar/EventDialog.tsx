'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, X } from 'lucide-react';
import type { CalendarEvent, CalendarEventInput, EventStatus, EventType, Role } from '@/lib/api';
import { CONSULTATION_MODES } from '@/lib/constants/practice-areas';
import { formatDuration, fromInputs, toDateInput, toTimeInput } from '@/lib/calendar/dates';
import { useLocale, useT } from '@/lib/i18n/locale';
import { DURATION_OPTIONS, EVENT_TYPES, STATUS_LABEL } from '@/lib/calendar/event-meta';

const field =
  'h-11 w-full rounded-lg border border-[rgba(31,26,18,0.14)] bg-[#F4EEE2] px-3 text-[14.5px] text-[#1F1A12] placeholder:text-[#6A6154]/70 outline-none transition-[border-color,box-shadow] focus:border-[#8F6A2A] focus:shadow-[0_0_0_3px_rgba(143,106,42,0.15)] [color-scheme:light]';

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
    const s = new Date(event.start);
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
  const panelRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<Element | null>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    previouslyFocused.current = document.activeElement;
    titleRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
      if (e.key !== 'Tab' || !panelRef.current) return;
      const nodes = panelRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])',
      );
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
      if (previouslyFocused.current instanceof HTMLElement) previouslyFocused.current.focus();
    };
  }, []);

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
  const titleId = `${uid}-title`;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="presentation">
      <div className="absolute inset-0 bg-[#1F1A12]/55" onClick={onClose} aria-hidden />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="nl-fade-up relative max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl border border-[rgba(31,26,18,0.14)] bg-[#FFFFFF] shadow-[0_24px_80px_rgba(60,40,10,0.22)] sm:max-w-[520px] sm:rounded-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[rgba(31,26,18,0.1)] bg-[#FFFFFF] px-6 py-4">
          <h2 id={titleId} className="font-playfair text-[22px] font-medium">
            {event ? t('Edit event') : t('Add event')}
          </h2>
          <button type="button" onClick={onClose} aria-label={t('Close')} className="-mr-2 flex h-11 w-11 items-center justify-center rounded-md text-[#6A6154] hover:text-[#1F1A12]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={submit} noValidate className="space-y-5 px-6 py-5">
          <fieldset>
            <legend className="mb-2 text-[13px] text-[#6A6154]">{t('Type')}</legend>
            <div className="grid grid-cols-2 gap-2">
              {EVENT_TYPES.map((et) => {
                const active = form.type === et.id;
                return (
                  <button
                    key={et.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => changeType(et.id)}
                    className={`flex h-12 items-center gap-2 rounded-lg border px-3 text-left text-[14px] sm:h-10 transition-colors ${
                      active
                        ? 'border-[#8F6A2A] bg-[rgba(143,106,42,0.08)] text-[#1F1A12]'
                        : 'border-[rgba(31,26,18,0.12)] text-[#6A6154] hover:text-[#1F1A12]'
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
              id={`${uid}-name`}
              value={form.title}
              maxLength={120}
              onChange={(e) => set('title', e.target.value)}
              aria-invalid={!!errors.title}
              placeholder={form.type === 'hearing' ? t('e.g. Civil Suit 214/2026: arguments') : t('e.g. Tenancy deposit dispute')}
              className={`${field} ${errors.title ? '!border-[#B4452B]' : ''}`}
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
                className={`${field} ${errors.date ? '!border-[#B4452B]' : ''}`}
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
            <label className="flex cursor-pointer items-center gap-2.5 text-[14px] text-[#1F1A12]">
              <input
                type="checkbox"
                checked={form.allDay}
                onChange={(e) => set('allDay', e.target.checked)}
                className="h-5 w-5 accent-[#8F6A2A]"
              />
              {t('All day')}
            </label>
            {!form.allDay && (
              <div className="flex items-center gap-2">
                <label htmlFor={`${uid}-dur`} className="text-[13px] text-[#6A6154]">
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
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6A6154]" aria-hidden />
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
              <legend className="mb-2 text-[13px] text-[#6A6154]">{t('Mode')}</legend>
              <div className="flex flex-wrap gap-2">
                {CONSULTATION_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={form.mode === m.id}
                    onClick={() => set('mode', form.mode === m.id ? '' : m.id)}
                    className={`h-11 rounded-full border px-4 text-[14px] sm:h-9 transition-colors ${
                      form.mode === m.id
                        ? 'border-[#8F6A2A] bg-[rgba(143,106,42,0.08)] text-[#8F6A2A]'
                        : 'border-[rgba(31,26,18,0.12)] text-[#6A6154] hover:text-[#1F1A12]'
                    }`}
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
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6A6154]" aria-hidden />
              </div>
            </Labelled>
          )}

          <div className="sticky bottom-0 -mx-6 -mb-5 flex flex-col-reverse gap-3 border-t border-[rgba(31,26,18,0.1)] bg-white px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 sm:static sm:mx-0 sm:mb-0 sm:flex-row sm:items-center sm:justify-between sm:px-0 sm:pb-0 sm:pt-5">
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
                    className="h-11 rounded-lg bg-[#B4452B] px-4 text-[14px] font-medium text-[#FFFDF8] disabled:opacity-50"
                  >
                    {t('Delete event')}
                  </button>
                  <button type="button" onClick={() => setConfirmDelete(false)} className="h-11 px-3 text-[14px] text-[#6A6154] hover:text-[#1F1A12]">
                    {t('Keep')}
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => setConfirmDelete(true)} className="h-11 px-1 text-left text-[14px] text-[#A33F27] hover:underline">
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
                className="h-12 flex-1 rounded-lg border border-[rgba(31,26,18,0.16)] px-5 text-[14.5px] text-[#1F1A12] hover:border-[#8F6A2A] sm:flex-none"
              >
                {t('Cancel')}
              </button>
              <button
                type="submit"
                disabled={busy}
                className="h-12 flex-1 rounded-lg bg-[#8F6A2A] px-6 text-[14.5px] font-medium text-[#FFFDF8] transition-colors hover:bg-[#7A5A22] disabled:opacity-60 sm:flex-none"
              >
                {busy ? t('Saving') : event ? t('Save changes') : t('Add event')}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

function Labelled({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  const t = useT();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] text-[#6A6154]">
        {t(label)}
      </label>
      {children}
      {error && (
        <p role="alert" className="mt-1.5 text-[12.5px] text-[#A33F27]">
          {t(error)}
        </p>
      )}
    </div>
  );
}
