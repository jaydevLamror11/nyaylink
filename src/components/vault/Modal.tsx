'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { useT } from '@/lib/i18n/locale';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Tailwind max-width class for desktop; phones get a bottom sheet. */
  widthClass?: string;
}

/** Bottom sheet on phones, centred dialog on larger screens. Traps focus and closes on Escape. */
export function Modal({ title, onClose, children, widthClass = 'sm:max-w-[520px]' }: ModalProps) {
  const t = useT();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    const previous = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
      if (e.key !== 'Tab' || !panelRef.current) return;
      const nodes = panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])',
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
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="presentation">
      <div className="absolute inset-0 bg-[#1F1A12]/55" onClick={onClose} aria-hidden />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`nl-fade-up relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-[rgba(31,26,18,0.14)] bg-[#FFFFFF] shadow-[0_24px_80px_rgba(60,40,10,0.22)] sm:rounded-2xl ${widthClass}`}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[rgba(31,26,18,0.1)] px-5 py-3 sm:px-6">
          <h2 id={titleId} className="min-w-0 truncate font-playfair text-[21px] font-medium">
            {title}
          </h2>
          <button type="button" onClick={onClose} aria-label={t('Close')} className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-[#6A6154] hover:text-[#1F1A12]">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const fieldCls =
  'h-11 w-full rounded-lg border border-[rgba(31,26,18,0.14)] bg-[#F4EEE2] px-3 text-[14.5px] text-[#1F1A12] placeholder:text-[#6A6154]/70 outline-none transition-[border-color,box-shadow] focus:border-[#8F6A2A] focus:shadow-[0_0_0_3px_rgba(143,106,42,0.15)] [color-scheme:light]';
