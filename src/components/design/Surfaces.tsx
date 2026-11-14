'use client';

import { useId, type HTMLAttributes, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Bell, ChevronRight, FileText, LockKeyhole, X } from 'lucide-react';
import { useLocale, useT } from '@/lib/i18n/locale';
import { buttonClass } from '@/components/primitives/styles';

export interface CardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> { title?: ReactNode; eyebrow?: string; action?: ReactNode; children: ReactNode }
export function Card({ title, eyebrow, action, children, className = '', ...props }: CardProps) {
  const id = useId();
  return <section {...props} aria-labelledby={title ? id : props['aria-labelledby']} className={`rounded-sheet border border-line bg-raised p-5 shadow-paper sm:p-6 ${className}`}>{(title || eyebrow || action) && <div className="mb-5 flex flex-wrap items-start justify-between gap-4">{(title || eyebrow) && <div className="min-w-0">{eyebrow && <p className="mb-2 text-eyebrow font-semibold uppercase text-bronze">{eyebrow}</p>}{title && <h3 id={id} className="font-display text-h3 font-semibold text-ink">{title}</h3>}</div>}{action}</div>}{children}</section>;
}

export interface StatStripProps { items: { value: string | number; label: string }[]; className?: string }
export function StatStrip({ items, className = '' }: StatStripProps) {
  const { locale } = useLocale();
  return <dl className={`grid divide-y divide-line rounded-sheet border border-line bg-raised shadow-paper sm:grid-flow-col sm:auto-cols-fr sm:divide-x sm:divide-y-0 ${className}`}>{items.map((item) => <div key={item.label} className="flex min-w-0 items-center gap-4 px-5 py-5 sm:px-7"><dd className="order-first shrink-0 font-display text-[44px] font-medium leading-none tracking-[-0.035em] text-forest sm:text-[56px]">{typeof item.value === 'number' ? new Intl.NumberFormat(locale === 'hi' ? 'hi-IN' : 'en-IN').format(item.value) : item.value}</dd><dt className="text-small text-ink-soft">{item.label}</dt></div>)}</dl>;
}

export function Monogram({ name, size = 'md', className = '' }: { name: string; size?: 'sm' | 'md'; className?: string }) {
  const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
  const initials = name.trim().split(/\s+/).slice(0, 2).map((word) => segmenter ? [...segmenter.segment(word)][0]?.segment ?? '' : Array.from(word)[0] ?? '').join('').toLocaleUpperCase();
  return <span aria-hidden className={`inline-flex shrink-0 items-center justify-center rounded-[14px] bg-sage font-medium text-forest ${size === 'sm' ? 'h-10 w-10 text-caption' : 'h-12 w-12 text-body'} ${className}`}>{initials || '—'}</span>;
}
export interface ListRowProps { name: string; title: ReactNode; meta?: ReactNode; action?: ReactNode; children?: ReactNode; className?: string }
export function ListRow({ name, title, meta, action, children, className = '' }: ListRowProps) {
  return <div className={`flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-line-soft py-4 last:border-b-0 ${className}`}><Monogram name={name} /><div className="min-w-0 flex-1"><div className="text-body font-semibold text-ink">{title}</div>{meta && <div className="mt-1 text-caption text-muted">{meta}</div>}{children}</div>{action && <div className="flex flex-wrap items-center gap-3">{action}</div>}</div>;
}
export function ContactHiddenBadge({ className = '' }: { className?: string }) {
  const t = useT();
  return <span className={`inline-flex min-h-7 items-center gap-1.5 rounded-control border border-line-strong bg-paper px-2.5 py-1 text-caption text-ink-soft ${className}`}><LockKeyhole className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />{t('Contact hidden')}</span>;
}
export interface FileRowProps { name: string; size: string; onOpen: () => void; disabled?: boolean; className?: string }
export function FileRow({ name, size, onOpen, disabled, className = '' }: FileRowProps) {
  const t = useT();
  return <div className={`flex items-center gap-3 border-b border-line-soft py-3 last:border-b-0 ${className}`}><span aria-hidden className="flex h-12 w-10 shrink-0 flex-col items-center justify-center rounded-control bg-sunk text-bronze"><FileText className="h-6 w-6" strokeWidth={1.5} /><span className="text-[9px] font-semibold leading-none">{name.toLowerCase().endsWith('.pdf') ? 'PDF' : t('File')}</span></span><div className="min-w-0 flex-1"><p className="break-words text-small font-semibold text-ink">{name}</p><p className="mt-1 text-caption text-muted">{size}</p></div><button type="button" disabled={disabled} onClick={onOpen} aria-label={t('Open {name}', { name })} className={buttonClass({ variant: 'ghost', size: 'sm', className: 'shrink-0' })}>{t('Open')}<ArrowUpRight className="h-4 w-4" strokeWidth={1.5} aria-hidden /></button></div>;
}
export interface TimelineRowProps { time: string; dateTime?: string; title: string; meta?: ReactNode; status?: 'success' | 'warning' | 'neutral'; className?: string }
export function TimelineRow({ time, dateTime, title, meta, status = 'neutral', className = '' }: TimelineRowProps) {
  const t = useT();
  const tone = status === 'success' ? 'bg-success' : status === 'warning' ? 'bg-warning' : 'bg-forest';
  const statusText = status === 'success' ? t('Confirmed') : status === 'warning' ? t('Requested') : t('Scheduled');
  return <div className={`grid grid-cols-[5.5rem_1rem_minmax(0,1fr)] items-start gap-3 border-b border-line-soft py-4 last:border-b-0 ${className}`}><time dateTime={dateTime} className="pt-0.5 text-small font-medium text-ink">{time}</time><span aria-hidden className={`mt-1.5 h-2.5 w-2.5 rounded-full ${tone}`} /><div className="min-w-0"><p className="text-small font-semibold text-ink">{title}</p><p className="mt-1 text-caption text-muted">{statusText}{meta ? <span> · {meta}</span> : null}</p></div></div>;
}
export interface BreadcrumbProps { items: { label: string; href?: string }[]; className?: string }
export function Breadcrumb({ items, className = '' }: BreadcrumbProps) {
  const t = useT();
  return <nav aria-label={t('Breadcrumb')} className={className}><ol className="flex flex-wrap items-center gap-1 text-caption">{items.map((item, index) => <li key={`${index}-${item.label}`} className="flex min-h-11 items-center gap-1">{index > 0 && <ChevronRight className="h-3.5 w-3.5 text-muted" strokeWidth={1.5} aria-hidden />}{item.href && index < items.length - 1 ? <Link href={item.href} className="inline-flex min-h-11 items-center rounded-control px-1.5 text-muted hover:text-forest hover:underline">{item.label}</Link> : <span aria-current={index === items.length - 1 ? 'page' : undefined} className="px-1.5 text-forest">{item.label}</span>}</li>)}</ol></nav>;
}
export interface NotificationBellProps { count?: number; onClick: () => void; className?: string }
export function NotificationBell({ count = 0, onClick, className = '' }: NotificationBellProps) {
  const t = useT();
  return <button type="button" onClick={onClick} aria-label={count > 0 ? t('Notifications, {count} unread', { count }) : t('Notifications')} className={`relative inline-flex h-11 w-11 items-center justify-center rounded-full text-forest transition-colors duration-base hover:bg-sage ${className}`}><Bell className="h-6 w-6" strokeWidth={1.5} aria-hidden />{count > 0 && <span aria-hidden className="absolute right-2 top-1.5 h-2.5 w-2.5 rounded-full border-2 border-paper bg-bronze" />}</button>;
}
export interface ToastProps { message: string; onDismiss?: () => void; tone?: 'success' | 'warning' | 'neutral'; className?: string }
export function Toast({ message, onDismiss, tone = 'neutral', className = '' }: ToastProps) {
  const t = useT();
  const toneClass = tone === 'success' ? 'border-success bg-success-tint' : tone === 'warning' ? 'border-warning bg-warning-tint' : 'border-line-strong bg-raised';
  return <div role="status" aria-live="polite" aria-atomic="true" className={`flex items-center justify-between gap-4 rounded-panel border py-3 pl-4 shadow-paper ${onDismiss ? 'pr-1.5' : 'pr-4'} ${toneClass} ${className}`}><p className="text-small text-ink">{message}</p>{onDismiss && <button type="button" onClick={onDismiss} aria-label={t('Dismiss notification')} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-muted hover:bg-sage hover:text-forest"><X className="h-4 w-4" strokeWidth={1.5} aria-hidden /></button>}</div>;
}
