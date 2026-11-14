'use client';

import { useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type KeyboardEvent, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { useT } from '@/lib/i18n/locale';
import { fieldBase, fieldBorder } from '@/components/primitives/styles';

export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
}

/** A filter/toggle chip, rather than a navigational tab. */
export function Chip({ selected = false, children, className = '', type = 'button', ...props }: ChipProps) {
  return <button type={type} aria-pressed={selected} className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-small font-medium transition-colors duration-base disabled:cursor-not-allowed disabled:opacity-50 ${selected ? 'border-forest bg-sage text-forest' : 'border-field bg-raised text-muted hover:border-forest hover:text-forest'} ${className}`} {...props}>{selected && <Check size={16} strokeWidth={1.5} aria-hidden />}{children}</button>;
}

export interface SegmentItem { value: string; label: string; panel: ReactNode }
export interface SegmentedTabsProps {
  label: string;
  items: SegmentItem[];
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
}

/** Native tabs with roving focus; panels remain mounted to retain local form state. */
export function SegmentedTabs({ label, items, value, onValueChange, className = '' }: SegmentedTabsProps) {
  const id = useId();
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const selected = Math.max(0, items.findIndex((item) => item.value === value));
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!items.length) return;
    let next = index;
    if (event.key === 'ArrowRight') next = (index + 1) % items.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + items.length) % items.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = items.length - 1;
    else return;
    event.preventDefault();
    onValueChange(items[next].value);
    tabs.current[next]?.focus();
  };
  return <div className={className}>
    <div role="tablist" aria-label={label} className="inline-flex max-w-full flex-wrap gap-1 rounded-panel border border-line bg-sunk p-1.5">
      {items.map((item, index) => <button key={item.value} ref={(node) => { tabs.current[index] = node; }} type="button" role="tab" id={`${id}-tab-${index}`} aria-selected={index === selected} aria-controls={`${id}-panel-${index}`} tabIndex={index === selected ? 0 : -1} onKeyDown={(event) => onKeyDown(event, index)} onClick={() => onValueChange(item.value)} className={`min-h-11 rounded-control px-4 text-small font-medium transition-colors duration-base ${index === selected ? 'bg-forest text-on-accent shadow-paper' : 'text-muted hover:bg-raised hover:text-forest'}`}>{item.label}</button>)}
    </div>
    {items.map((item, index) => <div key={item.value} role="tabpanel" id={`${id}-panel-${index}`} aria-labelledby={`${id}-tab-${index}`} hidden={index !== selected} tabIndex={0} className="mt-4 rounded-control">{item.panel}</div>)}
  </div>;
}

export interface ToggleProps { label: string; description?: string; checked: boolean; onCheckedChange: (checked: boolean) => void; disabled?: boolean; className?: string }
export function Toggle({ label, description, checked, onCheckedChange, disabled, className = '' }: ToggleProps) {
  const id = useId();
  return <div className={`flex min-h-12 items-center justify-between gap-5 ${className}`}>
    <div className="min-w-0"><span id={`${id}-label`} className="block text-small font-medium text-ink">{label}</span>{description && <p id={`${id}-description`} className="mt-1 text-caption text-muted">{description}</p>}</div>
    <button type="button" role="switch" aria-checked={checked} aria-labelledby={`${id}-label`} aria-describedby={description ? `${id}-description` : undefined} disabled={disabled} onClick={() => onCheckedChange(!checked)} className="flex h-11 w-14 shrink-0 items-center justify-center rounded-full disabled:cursor-not-allowed disabled:opacity-50">
      <span aria-hidden className={`relative block h-7 w-12 rounded-full border transition-colors duration-base ${checked ? 'border-forest bg-forest' : 'border-field bg-sunk-deep'}`}><span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-raised shadow-sm transition-transform duration-base motion-reduce:transition-none ${checked ? 'translate-x-5' : ''}`} /></span>
    </button>
  </div>;
}

export interface CheckboxItem { value: string; label: string; description?: string }
export interface CheckboxListProps { label: string; items: CheckboxItem[]; value: string[]; onValueChange: (value: string[]) => void; disabled?: boolean; className?: string }
export function CheckboxList({ label, items, value, onValueChange, disabled, className = '' }: CheckboxListProps) {
  const id = useId();
  return <fieldset disabled={disabled} className={className}><legend className="mb-3 text-small font-medium text-ink">{label}</legend><div className="divide-y divide-line-soft">
    {items.map((item, index) => <label key={item.value} className={`flex min-h-12 items-start gap-3 py-3 text-small ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}><input type="checkbox" checked={value.includes(item.value)} aria-labelledby={`${id}-${index}-label`} aria-describedby={item.description ? `${id}-${index}-description` : undefined} onChange={(event) => onValueChange(event.target.checked ? [...value, item.value] : value.filter((entry) => entry !== item.value))} className="mt-0.5 h-5 w-5 shrink-0 accent-forest" /><span><span id={`${id}-${index}-label`} className="block text-ink">{item.label}</span>{item.description && <span id={`${id}-${index}-description`} className="mt-1 block text-caption text-muted">{item.description}</span>}</span></label>)}
  </div></fieldset>;
}

interface FieldProps { label: string; hint?: string; error?: string; className?: string }
const describedBy = (id: string, hint?: string, error?: string, other?: string) => [other, hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined;
function FieldLabel({ id, label, hint, error, children }: FieldProps & { id: string; children: ReactNode }) {
  return <div><label htmlFor={id} className="mb-2 block text-small font-medium text-ink">{label}</label>{children}{hint && <p id={`${id}-hint`} className="mt-2 text-caption text-muted">{hint}</p>}{error && <p id={`${id}-error`} className="mt-2 text-caption text-danger">{error}</p>}</div>;
}

export type InputProps = FieldProps & InputHTMLAttributes<HTMLInputElement>;
export function Input({ id: givenId, label, hint, error, className = '', 'aria-describedby': extraDescription, ...props }: InputProps) {
  const autoId = useId(); const id = givenId ?? autoId;
  return <FieldLabel id={id} label={label} hint={hint} error={error}><input {...props} id={id} aria-invalid={error ? true : props['aria-invalid']} aria-describedby={describedBy(id, hint, error, extraDescription)} className={`${fieldBase} h-12 ${fieldBorder(error)} disabled:cursor-not-allowed disabled:bg-sunk disabled:text-muted ${className}`} /></FieldLabel>;
}
export type TextareaProps = FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>;
export function Textarea({ id: givenId, label, hint, error, className = '', 'aria-describedby': extraDescription, ...props }: TextareaProps) {
  const autoId = useId(); const id = givenId ?? autoId;
  return <FieldLabel id={id} label={label} hint={hint} error={error}><textarea rows={4} {...props} id={id} aria-invalid={error ? true : props['aria-invalid']} aria-describedby={describedBy(id, hint, error, extraDescription)} className={`${fieldBase} min-h-28 resize-y py-3 ${fieldBorder(error)} disabled:cursor-not-allowed disabled:bg-sunk disabled:text-muted ${className}`} /></FieldLabel>;
}
export type SelectProps = FieldProps & SelectHTMLAttributes<HTMLSelectElement> & { options: { value: string; label: string; disabled?: boolean }[] };
export function Select({ id: givenId, label, hint, error, options, className = '', 'aria-describedby': extraDescription, ...props }: SelectProps) {
  const autoId = useId(); const id = givenId ?? autoId;
  return <FieldLabel id={id} label={label} hint={hint} error={error}><div className="relative"><select {...props} id={id} aria-invalid={error ? true : props['aria-invalid']} aria-describedby={describedBy(id, hint, error, extraDescription)} className={`${fieldBase} h-12 appearance-none pr-11 ${fieldBorder(error)} disabled:cursor-not-allowed disabled:bg-sunk disabled:text-muted ${className}`}>{options.map((option) => <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>)}</select><ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" strokeWidth={1.5} aria-hidden /></div></FieldLabel>;
}

export interface SearchBarProps { label: string; placeholder?: string; value: string; onChange: (value: string) => void; onSearch?: () => void; disabled?: boolean; className?: string }
export function SearchBar({ label, placeholder, value, onChange, onSearch, disabled, className = '' }: SearchBarProps) {
  const t = useT(); const id = useId();
  const field = <><Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-forest" strokeWidth={1.5} aria-hidden /><input id={id} type="search" value={value} onChange={(event) => onChange(event.target.value)} disabled={disabled} placeholder={placeholder} className={`${fieldBase} h-12 border-field pl-12 ${onSearch ? 'pr-20' : 'pr-4'}`} />{onSearch && <button type="submit" disabled={disabled} className="absolute right-0.5 top-0.5 flex h-11 min-w-11 items-center justify-center rounded-control px-3 text-small font-medium text-forest hover:bg-sage disabled:opacity-50">{t('Search')}</button>}</>;
  return <div className={className}><label htmlFor={id} className="mb-2 block text-small font-medium text-ink">{label}</label>{onSearch ? <form role="search" onSubmit={(event) => { event.preventDefault(); if (!disabled) onSearch(); }} className="relative">{field}</form> : <div className="relative">{field}</div>}</div>;
}
