'use client';

import { useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowDownUp, CalendarDays, ChevronLeft, ChevronRight, List, Plus, Sparkles } from 'lucide-react';
import type { CalendarEvent, CalendarEventInput, EventType, Role } from '@/lib/api';
import { toast } from '@/components/auth/toast';
import { useEvents } from '@/lib/calendar/use-events';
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
  startOfMonth,
  weekdaysShort,
} from '@/lib/calendar/dates';
import { useLocale, useT } from '@/lib/i18n/locale';
import { EventDialog } from './EventDialog';
import { EventRow } from './EventRow';

type View = 'month' | 'agenda';
type Filter = 'all' | EventType;
type DialogState = null | { event: CalendarEvent | null; day: Date };

const card = 'rounded-xl border border-[rgba(31,26,18,0.12)] bg-[#FFFFFF]';

export function CalendarWorkspace({ role }: { role: Role }) {
  const params = useSearchParams();
  const t = useT();
  const { locale } = useLocale();
  const { events, error, reload, add, addMany, update, remove } = useEvents();

  const today = startOfDay(new Date());
  const initialKey = isDayKey(params.get('date')) ? params.get('date')! : dayKey(today);

  const [selectedKey, setSelectedKey] = useState(initialKey);
  const [month, setMonth] = useState(() => startOfMonth(parseDayKey(initialKey)));
  const [view, setView] = useState<View>('month');
  const [filter, setFilter] = useState<Filter>('all');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [showPast, setShowPast] = useState(false);
  const [dialog, setDialog] = useState<DialogState>(null);
  const gridRef = useRef<HTMLDivElement>(null);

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
      const d = new Date(input.start);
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
      <div className={`${card} p-8 text-center`}>
        <p className="text-[15px]">{t('Your calendar could not be loaded.')}</p>
        <button type="button" onClick={reload} className="mt-4 text-[14px] text-[#8F6A2A] underline-offset-4 hover:underline">
          {t('Try again')}
        </button>
      </div>
    );
  }

  const openNew = (day: Date) => setDialog({ event: null, day });

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12px] uppercase tracking-[0.2em] text-[#8F6A2A]">{t('Calendar')}</p>
          <h1 className="mt-2 font-playfair text-[30px] font-medium leading-tight sm:text-[36px]">
            {role === 'advocate' ? t('Your schedule') : t('Your appointments')}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => openNew(selectedDate)}
          className="hidden h-11 items-center gap-2 rounded-lg bg-[#8F6A2A] px-5 text-[14.5px] font-medium text-[#FFFDF8] transition-colors hover:bg-[#7A5A22] sm:inline-flex"
        >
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
        <div className="grid grid-cols-2 rounded-lg border border-[rgba(31,26,18,0.14)] bg-white p-0.5 sm:inline-flex" role="group" aria-label={t('Calendar view')}>
          <ViewButton active={view === 'month'} onClick={() => setView('month')} icon={<CalendarDays className="h-4 w-4" aria-hidden />} label={t('Month')} />
          <ViewButton active={view === 'agenda'} onClick={() => setView('agenda')} icon={<List className="h-4 w-4" aria-hidden />} label={t('Agenda')} />
        </div>
      </div>

      {events === null ? (
        <div className="mt-6 grid gap-5 xl:grid-cols-[1fr_320px]" aria-busy="true">
          <div className="h-[520px] animate-pulse rounded-xl bg-[#FFFFFF]" />
          <div className="h-64 animate-pulse rounded-xl bg-[#FFFFFF]" />
        </div>
      ) : (
        <>
          {events.length === 0 && (
            <div className="mt-6 flex flex-col gap-4 rounded-xl border border-dashed border-[rgba(143,106,42,0.4)] bg-[rgba(143,106,42,0.04)] p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-playfair text-[20px]">{t('Nothing scheduled yet')}</p>
                <p className="mt-1 max-w-lg text-[14px] leading-relaxed text-[#6A6154]">
                  {t('Add consultations, court dates, deadlines and reminders in one place.')}{' '}
                  {role === 'advocate' ? t('Hearings and filing deadlines are easy to miss; give each its own entry.') : t('Add the date of an advocate consultation or the day a document is due.')}
                </p>
              </div>
              <button
                type="button"
                onClick={loadSample}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-[#8F6A2A] px-5 text-[14px] text-[#7A5820] transition-colors hover:bg-[#8F6A2A] hover:text-[#FFFDF8]"
              >
                <Sparkles className="h-4 w-4" aria-hidden />
                {t('Load a sample schedule')}
              </button>
            </div>
          )}

          {view === 'month' ? (
            <div className="mt-6 grid items-start gap-5 xl:grid-cols-[1fr_320px]">
              <section className={`${card} p-4 sm:p-5`} aria-label={t('Month view')}>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h2 className="whitespace-nowrap font-playfair text-[20px] font-medium sm:text-[24px]" aria-live="polite">
                    {formatMonth(month, locale)}
                  </h2>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={goToday} className="h-11 rounded-lg border border-[rgba(31,26,18,0.14)] px-4 text-[13.5px] text-[#1F1A12] hover:border-[#8F6A2A]">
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

                <div className="grid grid-cols-7 gap-px text-center text-[11.5px] uppercase tracking-wider text-[#6A6154]" aria-hidden>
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
                  className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-[rgba(31,26,18,0.1)] bg-[rgba(31,26,18,0.08)]"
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
                          isSel ? 'bg-[#F6ECD6] ring-2 ring-inset ring-[#8F6A2A]' : inMonth ? 'bg-white hover:bg-[#FBF7EE]' : 'bg-[#F4EEE2] hover:bg-[#EFE8DA]'
                        }`}
                      >
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-[12.5px] ${
                            isToday ? 'bg-[#8F6A2A] font-semibold text-[#FFFDF8]' : inMonth ? 'text-[#1F1A12]' : 'text-[#6A6154]/50'
                          }`}
                        >
                          {d.getDate()}
                        </span>
                        {/* Phones: dots. Larger screens: titled chips. */}
                        <span className="flex flex-wrap gap-1 sm:hidden" aria-hidden>
                          {list.slice(0, 4).map((e) => (
                            <span key={e.id} className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: typeColor(e.type), opacity: e.status === 'scheduled' ? 1 : 0.35 }} />
                          ))}
                        </span>
                        <span className="hidden flex-col gap-0.5 sm:flex" aria-hidden>
                          {list.slice(0, 2).map((e) => (
                            <span
                              key={e.id}
                              className={`truncate rounded px-1.5 py-0.5 text-[11.5px] leading-tight ${e.status === 'cancelled' ? 'line-through' : ''}`}
                              style={{
                                backgroundColor: `${typeColor(e.type)}22`,
                                color: typeColor(e.type),
                                opacity: e.status === 'scheduled' ? 1 : 0.55,
                              }}
                            >
                              {e.sample ? t.opt(e.title) : e.title}
                            </span>
                          ))}
                          {list.length > 2 && <span className="px-1 text-[11px] text-[#6A6154]">{t('+{n} more', { n: list.length - 2 })}</span>}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className={`${card} p-5 xl:sticky xl:top-24`} aria-label={t('Selected day')}>
                <p className="text-[12px] uppercase tracking-[0.16em] text-[#8F6A2A]">
                  {relativeDay(selectedDate, locale)?.label ?? t('Selected day')}
                </p>
                <h2 className="mt-1.5 font-playfair text-[22px] font-medium leading-snug">{formatLongDay(selectedDate, locale)}</h2>
                <div className="mt-4 space-y-2.5">
                  {dayEvents.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-[rgba(31,26,18,0.14)] px-4 py-6 text-center text-[13.5px] text-[#6A6154]">
                      {t('Nothing on this day.')}
                    </p>
                  ) : (
                    dayEvents.map((e) => <EventRow key={e.id} event={e} onEdit={(ev) => setDialog({ event: ev, day: selectedDate })} onToggleDone={toggleDone} />)
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => openNew(selectedDate)}
                  className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[rgba(31,26,18,0.16)] text-[13.5px] text-[#1F1A12] transition-colors hover:border-[#8F6A2A]"
                >
                  <Plus className="h-4 w-4" aria-hidden />
                  {t('Add to this day')}
                </button>
              </section>
            </div>
          ) : (
            <section className={`${card} mt-6 p-4 sm:p-6`} aria-label={t('Agenda view')}>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-playfair text-[22px] font-medium">{showPast ? t('All events') : t('Upcoming events')}</h2>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSortDir(sortDir === 'asc' ? 'desc' : 'asc')}
                    className="inline-flex h-11 items-center gap-2 rounded-lg border border-[rgba(31,26,18,0.14)] px-3.5 text-[13.5px] text-[#1F1A12] hover:border-[#8F6A2A]"
                  >
                    <ArrowDownUp className="h-3.5 w-3.5" aria-hidden />
                    {sortDir === 'asc' ? t('Soonest first') : t('Latest first')}
                  </button>
                  <label className="flex h-11 cursor-pointer items-center gap-2 rounded-lg border border-[rgba(31,26,18,0.14)] px-3 text-[13.5px] text-[#1F1A12]">
                    <input type="checkbox" checked={showPast} onChange={(e) => setShowPast(e.target.checked)} className="h-4 w-4 accent-[#8F6A2A]" />
                    {t('Include past')}
                  </label>
                </div>
              </div>

              {agendaGroups.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[rgba(31,26,18,0.14)] px-4 py-10 text-center text-[14px] text-[#6A6154]">
                  {events.length === 0 ? t('No events yet.') : showPast ? t('No events match this filter.') : t('No upcoming events match this filter. Turn on "Include past" to see earlier ones.')}
                </p>
              ) : (
                <div className="space-y-7">
                  {agendaGroups.map(([k, list]) => {
                    const d = parseDayKey(k);
                    const rel = relativeDay(d, locale);
                    return (
                      <div key={k}>
                        <h3 className="mb-2.5 flex items-baseline gap-3 border-b border-[rgba(31,26,18,0.08)] pb-2">
                          <span className="font-playfair text-[18px]">{formatLongDay(d, locale)}</span>
                          {rel && <span className={`text-[12.5px] ${rel.kind === 'today' ? 'text-[#8F6A2A]' : 'text-[#6A6154]'}`}>{rel.label}</span>}
                        </h3>
                        <div className="space-y-2.5">
                          {list.map((e) => (
                            <EventRow key={e.id} event={e} onEdit={(ev) => setDialog({ event: ev, day: d })} onToggleDone={toggleDone} />
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          <p className="mt-6 text-[12.5px] leading-relaxed text-[#6A6154]">
            {role === 'advocate' ? t('Demo mode: your calendar is saved in this browser only. Entries are not shared with clients and no reminders are sent.') : t('Demo mode: your calendar is saved in this browser only. Entries are not shared with advocates and no reminders are sent.')}
          </p>
        </>
      )}

      {!dialog && (
        <button
          type="button"
          onClick={() => openNew(selectedDate)}
          aria-label={t('Add event')}
          className="fixed bottom-[calc(80px+env(safe-area-inset-bottom))] right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[#8F6A2A] text-[#FFFDF8] shadow-[0_8px_24px_rgba(60,40,10,0.3)] transition-transform active:scale-95 sm:hidden"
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

const typeColor = (t: EventType) => EVENT_TYPES.find((x) => x.id === t)?.color ?? '#6A6154';

function FilterChip({ active, onClick, label, count, color }: { active: boolean; onClick: () => void; label: string; count: number; color?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 text-[13.5px] transition-colors ${
        active ? 'border-[#8F6A2A] bg-[rgba(143,106,42,0.1)] text-[#1F1A12]' : 'border-[rgba(31,26,18,0.14)] text-[#6A6154] hover:text-[#1F1A12]'
      }`}
    >
      {color && <span aria-hidden className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />}
      {label}
      <span className="text-[12px] text-[#6A6154]">{count}</span>
    </button>
  );
}

function ViewButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-md px-4 text-[13.5px] transition-colors ${
        active ? 'bg-[rgba(143,106,42,0.14)] text-[#7A5820]' : 'text-[#6A6154] hover:text-[#1F1A12]'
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
      className="flex h-11 w-11 items-center justify-center rounded-lg border border-[rgba(31,26,18,0.14)] text-[#1F1A12] hover:border-[#8F6A2A]"
    >
      {children}
    </button>
  );
}
