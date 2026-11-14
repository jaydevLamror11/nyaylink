'use client';

import { useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowDownUp, CalendarDays, ChevronLeft, ChevronRight, List, Plus, Sparkles } from 'lucide-react';
import { ApiError, USE_MOCKS, type CalendarEvent, type CalendarEventInput, type EventType, type Role } from '@/lib/api';
import { toast } from '@/components/auth/toast';
import { useEvents } from '@/lib/calendar/use-events';
import { useBookings } from '@/lib/calendar/use-bookings';
import { isBookingItem, weekKeysFor } from '@/lib/calendar/bookings';
import { sampleEvents } from '@/lib/calendar/sample';
import { EVENT_TYPES } from '@/lib/calendar/event-meta';
import {
  addDays,
  addMonths,
  dayKey,
  eventStart,
  formatLongDay,
  formatMonth,
  groupByDay,
  isDayKey,
  isSameMonth,
  monthGrid,
  parseDayKey,
  relativeDay,
  sortEvents,
  startOfDay,
  nowWall,
  toWall,
  startOfMonth,
  weekdaysShort,
} from '@/lib/calendar/dates';
import { useLocale, useT } from '@/lib/i18n/locale';
import { EventDialog } from './EventDialog';
import { BookingRow } from './BookingRow';
import { EventRow } from './EventRow';
import { Notice } from '@/components/primitives/Notice';
import { Skeleton } from '@/components/primitives/Skeleton';
import { buttonClass, chipClass, panelCls } from '@/components/primitives/styles';

type View = 'month' | 'agenda';
type Filter = 'all' | EventType;
type DialogState = null | { event: CalendarEvent | null; day: Date };

export function CalendarWorkspace({ role }: { role: Role }) {
  const params = useSearchParams();
  const t = useT();
  const { locale } = useLocale();
  const { events: ownEvents, error, reload, add, addMany, update, remove } = useEvents();

  const today = startOfDay(nowWall());
  const initialKey = isDayKey(params.get('date')) ? params.get('date')! : dayKey(today);

  const [selectedKey, setSelectedKey] = useState(initialKey);
  const [month, setMonth] = useState(() => startOfMonth(parseDayKey(initialKey)));
  const [view, setView] = useState<View>('month');
  const [filter, setFilter] = useState<Filter>('all');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [showPast, setShowPast] = useState(false);
  const [dialog, setDialog] = useState<DialogState>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const [completingId, setCompletingId] = useState<string | null>(null);

  // Advocates also see client bookings, read-only, for the weeks on screen (the month grid, plus the agenda's range).
  const isAdvocate = role === 'advocate';
  const weeksOnScreen = [
    ...monthGrid(month),
    ...(view === 'agenda' ? Array.from({ length: showPast ? 17 : 9 }, (_, i) => addDays(today, (i - (showPast ? 8 : 0)) * 7)) : []),
  ];
  const bookings = useBookings(isAdvocate, weekKeysFor(weeksOnScreen));
  const events = ownEvents === null ? null : [...ownEvents, ...bookings.items];

  const closeDialog = () => setDialog(null);

  const visible = (events ?? []).filter((e) => filter === 'all' || e.type === filter);
  const byDay = groupByDay(visible);
  const counts: Record<string, number> = { all: events?.length ?? 0 };
  for (const et of EVENT_TYPES) counts[et.id] = (events ?? []).filter((e) => e.type === et.id).length;

  const todayKey = dayKey(today);
  const selectedDate = parseDayKey(selectedKey);
  const dayEvents = sortEvents(byDay.get(selectedKey) ?? [], 'asc');
  const cells = monthGrid(month);
  const cellKeys = new Set(cells.map(dayKey));
  const tabKey = cellKeys.has(selectedKey) && isSameMonth(parseDayKey(selectedKey), month) ? selectedKey : dayKey(month);

  const goMonth = (m: Date) => {
    setMonth(m);
    setSelectedKey(isSameMonth(m, today) ? todayKey : dayKey(m));
  };
  const goToday = () => {
    setMonth(startOfMonth(today));
    setSelectedKey(todayKey);
  };
  const select = (d: Date) => {
    setSelectedKey(dayKey(d));
    if (!isSameMonth(d, month)) setMonth(startOfMonth(d));
  };

  const onGridKey = (e: React.KeyboardEvent) => {
    const delta: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (!(e.key in delta)) return;
    e.preventDefault();
    const next = addDays(selectedDate, delta[e.key]);
    select(next);
    requestAnimationFrame(() =>
      gridRef.current?.querySelector<HTMLButtonElement>(`[data-day="${dayKey(next)}"]`)?.focus(),
    );
  };

  const save = async (input: CalendarEventInput, id?: string) => {
    try {
      if (id) await update(id, input);
      else await add(input);
      toast(id ? t('Event updated.') : t('Event added.'));
      const d = toWall(new Date(input.start));
      setSelectedKey(dayKey(d));
      setMonth(startOfMonth(d));
      setDialog(null);
    } catch {
      toast(t('Could not save this event. Please try again.'));
    }
  };

  const del = async (id: string) => {
    try {
      await remove(id);
      toast(t('Event deleted.'));
      setDialog(null);
    } catch {
      toast(t('Could not delete this event. Please try again.'));
    }
  };

  const toggleDone = async (e: CalendarEvent) => {
    try {
      await update(e.id, { status: e.status === 'completed' ? 'scheduled' : 'completed' });
    } catch {
      toast(t('Could not update this event.'));
    }
  };

  const completeBooking = async (id: string) => {
    if (completingId) return;
    setCompletingId(id);
    try {
      await bookings.complete(id);
      toast(t('Marked as completed.'));
    } catch (err) {
      toast(err instanceof ApiError && err.code === 'slot_not_passed' ? t('This consultation has not taken place yet.') : t('Could not mark this as completed.'));
      bookings.reload();
    } finally {
      setCompletingId(null);
    }
  };

  const renderRow = (e: CalendarEvent, day: Date, showDate?: boolean) =>
    isBookingItem(e) ? (
      <BookingRow key={e.id} item={e} showDate={showDate} onComplete={completeBooking} completing={completingId !== null} />
    ) : (
      <EventRow key={e.id} event={e} showDate={showDate} onEdit={(ev) => setDialog({ event: ev, day })} onToggleDone={toggleDone} />
    );

  const loadSample = async () => {
    try {
      await addMany(sampleEvents(role));
      toast(t('Sample schedule added. Delete it any time.'));
    } catch {
      toast(t('Could not add the sample schedule.'));
    }
  };

  // Agenda: upcoming by default, optionally include past; sorted by the chosen direction.
  const startToday = today.getTime();
  const agendaGroups = Array.from(
    groupByDay(sortEvents(visible.filter((e) => showPast || eventStart(e).getTime() >= startToday), sortDir)).entries(),
  );

  if (error) {
    return (
      <Notice tone="danger" title={t('Your calendar could not be loaded.')}>
        <button type="button" onClick={reload} className={buttonClass({ variant: 'secondary', size: 'sm', className: 'mt-3' })}>
          {t('Try again')}
        </button>
      </Notice>
    );
  }

  const openNew = (day: Date) => setDialog({ event: null, day });

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-forest text-h1 font-medium">
            {role === 'advocate' ? t('Your schedule') : t('Your appointments')}
          </h1>
        </div>
        <button type="button" onClick={() => openNew(selectedDate)} className={buttonClass({ size: 'md', className: 'hidden sm:inline-flex' })}>
          <Plus className="h-4 w-4" aria-hidden />
          {t('Add event')}
        </button>
      </div>

      {/* Toolbar */}
      <div className="mt-5 flex flex-col-reverse gap-3 sm:mt-6 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0" role="group" aria-label={t('Filter by type')}>
          <FilterChip active={filter === 'all'} onClick={() => setFilter('all')} label={t('All')} count={counts.all} />
          {EVENT_TYPES.map((et) => (
            <FilterChip
              key={et.id}
              active={filter === et.id}
              onClick={() => setFilter(filter === et.id ? 'all' : et.id)}
              label={t(et.plural)}
              count={counts[et.id]}
              color={et.color}
            />
          ))}
        </div>
        <div className="grid grid-cols-2 rounded-control border border-line bg-raised p-0.5 sm:inline-flex" role="group" aria-label={t('Calendar view')}>
          <ViewButton active={view === 'month'} onClick={() => setView('month')} icon={<CalendarDays className="h-4 w-4" aria-hidden />} label={t('Month')} />
          <ViewButton active={view === 'agenda'} onClick={() => setView('agenda')} icon={<List className="h-4 w-4" aria-hidden />} label={t('Agenda')} />
        </div>
      </div>

      {events === null ? (
        <div role="status" aria-label={t('Loading')} className="mt-6 grid gap-5 xl:grid-cols-[1fr_320px]">
          <Skeleton className="h-[420px] rounded-panel sm:h-[520px]" />
          <Skeleton className="h-48 rounded-panel xl:h-64" />
        </div>
      ) : (
        <>
          {events.length === 0 && (
            <div className="mt-6 flex flex-col gap-4 rounded-panel border border-dashed border-bronze/40 bg-bronze/[0.06] p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-display text-h3">{t('Nothing scheduled yet')}</p>
                <p className="mt-1 max-w-lg text-small text-muted">
                  {t('Add consultations, court dates, deadlines and reminders in one place.')}{' '}
                  {role === 'advocate' ? t('Hearings and filing deadlines are easy to miss; give each its own entry.') : t('Add the date of an advocate consultation or the day a document is due.')}
                </p>
              </div>
              <button type="button" onClick={loadSample} className={buttonClass({ variant: 'secondary', size: 'md', className: 'shrink-0' })}>
                <Sparkles className="h-4 w-4" aria-hidden />
                {t('Load a sample schedule')}
              </button>
            </div>
          )}

          {view === 'month' ? (
            <div className="mt-6 grid items-start gap-5 xl:grid-cols-[1fr_320px]">
              <section className={`${panelCls} p-4 sm:p-5`} aria-label={t('Month view')}>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h2 className="whitespace-nowrap font-display text-h3 font-medium" aria-live="polite">
                    {formatMonth(month, locale)}
                  </h2>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={goToday} className="mr-1 h-11 rounded-control border border-line-strong px-4 text-small text-ink transition-colors hover:border-bronze">
                      {t('Today')}
                    </button>
                    <IconBtn label={t('Previous month')} onClick={() => goMonth(addMonths(month, -1))}>
                      <ChevronLeft className="h-4 w-4" aria-hidden />
                    </IconBtn>
                    <IconBtn label={t('Next month')} onClick={() => goMonth(addMonths(month, 1))}>
                      <ChevronRight className="h-4 w-4" aria-hidden />
                    </IconBtn>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-px text-center text-caption text-muted" aria-hidden>
                  {weekdaysShort(locale).map((w) => (
                    <div key={w} className="pb-2">
                      {w}
                    </div>
                  ))}
                </div>
                <div
                  ref={gridRef}
                  onKeyDown={onGridKey}
                  role="group"
                  aria-label={`${formatMonth(month, locale)}. ${t('Use arrow keys to move between days.')}`}
                  className="grid grid-cols-7 gap-px overflow-hidden rounded-control border border-line-soft bg-line-soft"
                >
                  {cells.map((d) => {
                    const k = dayKey(d);
                    const list = sortEvents(byDay.get(k) ?? [], 'asc');
                    const inMonth = isSameMonth(d, month);
                    const isToday = k === todayKey;
                    const isSel = k === selectedKey;
                    return (
                      <button
                        key={k}
                        type="button"
                        data-day={k}
                        tabIndex={k === tabKey ? 0 : -1}
                        onClick={() => select(d)}
                        onDoubleClick={() => openNew(d)}
                        aria-pressed={isSel}
                        aria-label={`${formatLongDay(d, locale)}, ${list.length ? (list.length === 1 ? t('1 event') : t('{n} events', { n: list.length })) : t('no events')}${isToday ? `, ${t('today')}` : ''}`}
                        className={`relative flex min-h-[50px] flex-col items-stretch gap-0.5 p-1 text-left transition-colors sm:min-h-[92px] sm:p-2 ${
                          isSel ? 'bg-bronze/10 ring-2 ring-inset ring-bronze' : inMonth ? 'bg-raised hover:bg-paper' : 'bg-sunk hover:bg-sunk-deep'
                        }`}
                      >
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-caption ${
                            isToday ? 'bg-bronze font-semibold text-on-accent' : inMonth ? 'text-ink' : 'text-muted'
                          }`}
                        >
                          {d.getUTCDate()}
                        </span>
                        {/* Phones: dots. Larger screens: titled chips. */}
                        <span className="flex flex-wrap gap-1 sm:hidden" aria-hidden>
                          {list.slice(0, 4).map((e) => (
                            <span key={e.id} className="h-1.5 w-1.5 rounded-full" style={dotStyle(e)} />
                          ))}
                        </span>
                        <span className="hidden flex-col gap-0.5 sm:flex" aria-hidden>
                          {list.slice(0, 2).map((e) => (
                            <span
                              key={e.id}
                              className={`truncate rounded px-1.5 py-0.5 text-caption leading-tight ${e.status === 'cancelled' ? 'line-through' : ''}`}
                              style={chipStyle(e)}
                            >
                              {isBookingItem(e) ? (e.withName ? t('Consultation with {name}', { name: e.withName }) : t('Consultation')) : e.sample ? t.opt(e.title) : e.title}
                            </span>
                          ))}
                          {list.length > 2 && <span className="px-1 text-caption text-muted">{t('+{n} more', { n: list.length - 2 })}</span>}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className={`${panelCls} p-5 xl:sticky xl:top-24`} aria-label={t('Selected day')}>
                <p className="text-small font-medium text-bronze-deep">
                  {relativeDay(selectedDate, locale)?.label ?? t('Selected day')}
                </p>
                <h2 className="mt-1 font-display text-h3 font-medium">{formatLongDay(selectedDate, locale)}</h2>
                <div className="mt-4 space-y-2.5">
                  {dayEvents.length === 0 ? (
                    <p className="rounded-control border border-dashed border-line px-4 py-6 text-center text-small text-muted">
                      {t('Nothing on this day.')}
                    </p>
                  ) : (
                    dayEvents.map((e) => renderRow(e, selectedDate))
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => openNew(selectedDate)}
                  className={buttonClass({ variant: 'secondary', size: 'md', full: true, className: 'mt-4' })}
                >
                  <Plus className="h-4 w-4" aria-hidden />
                  {t('Add to this day')}
                </button>
              </section>
            </div>
          ) : (
            <section className={`${panelCls} mt-6 p-4 sm:p-6`} aria-label={t('Agenda view')}>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-h3 font-medium">{showPast ? t('All events') : t('Upcoming events')}</h2>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSortDir(sortDir === 'asc' ? 'desc' : 'asc')}
                    className="inline-flex h-11 items-center gap-2 rounded-control border border-line-strong px-3.5 text-small text-ink transition-colors hover:border-bronze"
                  >
                    <ArrowDownUp className="h-3.5 w-3.5" aria-hidden />
                    {sortDir === 'asc' ? t('Soonest first') : t('Latest first')}
                  </button>
                  <label className="flex h-11 cursor-pointer items-center gap-2 rounded-control border border-line-strong px-3 text-small text-ink">
                    <input type="checkbox" checked={showPast} onChange={(e) => setShowPast(e.target.checked)} className="h-4 w-4 accent-bronze" />
                    {t('Include past')}
                  </label>
                </div>
              </div>

              {agendaGroups.length === 0 ? (
                <p className="rounded-control border border-dashed border-line px-4 py-10 text-center text-small text-muted">
                  {events.length === 0 ? t('No events yet.') : showPast ? t('No events match this filter.') : t('No upcoming events match this filter. Turn on "Include past" to see earlier ones.')}
                </p>
              ) : (
                <div className="space-y-7">
                  {agendaGroups.map(([k, list]) => {
                    const d = parseDayKey(k);
                    const rel = relativeDay(d, locale);
                    return (
                      <div key={k}>
                        <h3 className="mb-2.5 flex items-baseline gap-3 border-b border-line-soft pb-2">
                          <span className="font-display text-h3">{formatLongDay(d, locale)}</span>
                          {rel && <span className={`text-caption ${rel.kind === 'today' ? 'text-bronze-deep' : 'text-muted'}`}>{rel.label}</span>}
                        </h3>
                        <div className="space-y-2.5">
                          {list.map((e) => renderRow(e, d))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {bookings.failed && (
            <Notice tone="warning" className="mt-6">
              {t('Some client bookings could not be loaded.')}{' '}
              <button type="button" onClick={bookings.reload} className="underline underline-offset-4">{t('Try again')}</button>
            </Notice>
          )}
          {isAdvocate && (
            <p className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-caption text-muted">
              <span>{t('Client bookings (read-only):')}</span>
              <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-3 w-3 rounded-sm border" style={{ borderColor: BRONZE }} />{t('Requested')}</span>
              <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-3 w-3 rounded-sm" style={{ backgroundColor: BRONZE }} />{t('Confirmed')}</span>
              <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-3 w-3 rounded-sm" style={{ backgroundColor: `${BRONZE}55` }} />{t('Completed')}</span>
            </p>
          )}
          {USE_MOCKS && <p className="mt-6 text-caption text-muted">
            {role === 'advocate' ? t('Demo mode: your calendar is saved in this browser only. Entries are not shared with clients and no reminders are sent.') : t('Demo mode: your calendar is saved in this browser only. Entries are not shared with advocates and no reminders are sent.')}
          </p>}
        </>
      )}

      {!dialog && (
        <button
          type="button"
          onClick={() => openNew(selectedDate)}
          aria-label={t('Add event')}
          className="fixed bottom-[calc(80px+env(safe-area-inset-bottom))] right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-bronze text-on-accent shadow-lift transition-transform active:scale-95 sm:hidden"
        >
          <Plus className="h-6 w-6" aria-hidden />
        </button>
      )}

      {dialog && (
        <EventDialog role={role} event={dialog.event} defaultDay={dialog.day} onClose={closeDialog} onSave={save} onDelete={del} />
      )}
    </div>
  );
}

const BRONZE = '#8F6A2A';
/** Bookings: requested = outline, confirmed = filled, completed = muted. Own events keep their type colour. */
function chipStyle(e: CalendarEvent): React.CSSProperties {
  if (isBookingItem(e)) {
    const s = e.booking.status;
    if (s === 'requested') return { border: `1px solid ${BRONZE}`, color: BRONZE };
    if (s === 'confirmed') return { backgroundColor: BRONZE, color: '#FFFFFF' };
    return { backgroundColor: `${BRONZE}22`, color: BRONZE, opacity: 0.55 };
  }
  return { backgroundColor: `${typeColor(e.type)}22`, color: typeColor(e.type), opacity: e.status === 'scheduled' ? 1 : 0.55 };
}
function dotStyle(e: CalendarEvent): React.CSSProperties {
  if (isBookingItem(e)) {
    const s = e.booking.status;
    if (s === 'requested') return { border: `1.5px solid ${BRONZE}` };
    return { backgroundColor: BRONZE, opacity: s === 'confirmed' ? 1 : 0.35 };
  }
  return { backgroundColor: typeColor(e.type), opacity: e.status === 'scheduled' ? 1 : 0.35 };
}

const typeColor = (t: EventType) => EVENT_TYPES.find((x) => x.id === t)?.color ?? '#6A6154';

function FilterChip({ active, onClick, label, count, color }: { active: boolean; onClick: () => void; label: string; count: number; color?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={chipClass(active, 'shrink-0 gap-2 whitespace-nowrap')}
    >
      {color && <span aria-hidden className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />}
      {label}
      <span className="text-caption text-muted">{count}</span>
    </button>
  );
}

function ViewButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-control px-4 text-small transition-colors ${
        active ? 'bg-sage text-forest font-medium shadow-xs' : 'text-muted hover:text-ink'
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex h-11 w-11 items-center justify-center rounded-control border border-line-strong text-ink transition-colors hover:border-forest/40"
    >
      {children}
    </button>
  );
}
