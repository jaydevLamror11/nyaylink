'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { dayParts } from '@/lib/booking/ist';
import { useLocale, useT } from '@/lib/i18n/locale';
import { Skeleton } from '@/components/primitives/Skeleton';

interface Props {
  /** null while loading. */
  days: { date: string; count: number }[] | null;
  selected: string;
  onPick: (date: string) => void;
}

const TILE = 'h-[68px] w-[58px] shrink-0 snap-start';

/**
 * The next 14 days as one swipeable row that stays inside the panel: native scrolling with snap on touch,
 * arrows and edge fades on larger screens. Days with no free slots are muted and cannot be picked.
 */
export function DayStrip({ days, selected, onPick }: Props) {
  const t = useT();
  const { locale } = useLocale();
  const scroller = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ left: false, right: false });

  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setEdge({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure, days]);

  // Keep the selected day in view (it is chosen automatically when the panel opens). Scrolls the strip only,
  // never the page.
  useEffect(() => {
    const el = scroller.current;
    const tile = el?.querySelector<HTMLElement>(`[data-day="${selected}"]`);
    if (!el || !tile) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: tile.offsetLeft - (el.clientWidth - tile.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
  }, [selected, days]);

  const page = (dir: -1 | 1) => {
    const el = scroller.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  };

  const arrow = 'absolute top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-line-strong bg-raised text-ink shadow-sm transition-colors hover:border-bronze md:flex';

  return (
    <div className="relative min-w-0">
      <div
        ref={scroller}
        onScroll={measure}
        role="group"
        aria-label={t('Days with available times')}
        className="flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain scroll-smooth pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {days === null
          ? Array.from({ length: 14 }, (_, i) => <Skeleton key={i} className={`${TILE} rounded-control`} />)
          : days.map(({ date, count }) => {
              const p = dayParts(date, locale);
              const on = date === selected;
              const open = count > 0;
              return (
                <button
                  key={date}
                  type="button"
                  data-day={date}
                  disabled={!open}
                  aria-pressed={on}
                  aria-label={`${p.weekday} ${p.day} ${p.month}${open ? '' : `, ${t('no slots')}`}`}
                  onClick={() => onPick(date)}
                  className={`${TILE} flex flex-col items-center justify-center rounded-control border text-small transition-colors duration-base ${
                    on
                      ? 'border-forest/30 bg-sage text-forest font-medium shadow-xs'
                      : open
                        ? 'border-line-strong text-ink hover:border-forest/40'
                        : 'cursor-not-allowed border-line-soft bg-sunk/60 text-muted/70'
                  }`}
                >
                  <span className="text-caption text-muted">{p.weekday}</span>
                  <span className="font-display text-h3 leading-none">{p.day}</span>
                  <span className="text-caption text-muted">{open ? p.month : '—'}</span>
                </button>
              );
            })}
      </div>

      {/* Edge fades say "there is more this way"; they let taps through. */}
      <div aria-hidden className={`pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-raised to-transparent transition-opacity duration-base ${edge.left ? 'opacity-100' : 'opacity-0'}`} />
      <div aria-hidden className={`pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-raised to-transparent transition-opacity duration-base ${edge.right ? 'opacity-100' : 'opacity-0'}`} />
      {edge.left && (
        <button type="button" aria-label={t('Earlier days')} onClick={() => page(-1)} className={`${arrow} -left-3`}>
          <ChevronLeft className="h-4 w-4" aria-hidden />
        </button>
      )}
      {edge.right && (
        <button type="button" aria-label={t('Later days')} onClick={() => page(1)} className={`${arrow} -right-3`}>
          <ChevronRight className="h-4 w-4" aria-hidden />
        </button>
      )}
    </div>
  );
}
