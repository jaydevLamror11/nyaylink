'use client';

import {
  forwardRef,
  useId,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
} from 'react';
import { Check, ChevronDown, Eye, EyeOff } from 'lucide-react';
import { t } from '@/lib/i18n/auth';
import { passwordChecks } from '@/lib/validation/auth';
import type { Role } from '@/lib/api';

export const inputBase =
  'h-12 w-full rounded-lg border bg-[#0E1420] px-3.5 text-[15px] text-[#F3EDE2] placeholder:text-[#A39B8C]/70 outline-none transition-[border-color,box-shadow] duration-150 focus:border-[#C9A46A] focus:shadow-[0_0_0_3px_rgba(201,164,106,0.15)] focus-visible:!outline-none';
export const borderFor = (error?: string) =>
  error ? 'border-[#E07A5F]' : 'border-[rgba(243,237,226,0.12)]';

export function AuthHeading({ title, subtitle }: { title: string; subtitle?: ReactNode }) {
  return (
    <div className="mb-6">
      <h1 className="font-playfair text-[28px] font-medium leading-tight text-[#F3EDE2] sm:text-[32px]">{title}</h1>
      {subtitle && <p className="mt-2 text-[15px] text-[#A39B8C]">{subtitle}</p>}
    </div>
  );
}

export function RoleToggle({ value, onChange }: { value: Role; onChange: (r: Role) => void }) {
  const roles: Role[] = ['client', 'advocate'];
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      const next = value === 'client' ? 'advocate' : 'client';
      const target = e.key === 'Home' ? 'client' : e.key === 'End' ? 'advocate' : next;
      onChange(target);
      requestAnimationFrame(() => document.getElementById(`role-tab-${target}`)?.focus());
    }
  };
  return (
    <div
      role="tablist"
      aria-label={t.roleLabel}
      onKeyDown={onKey}
      className="mb-6 grid h-11 grid-cols-2 gap-1 rounded-lg border border-[rgba(243,237,226,0.12)] p-1"
    >
      {roles.map((r) => {
        const active = r === value;
        return (
          <button
            key={r}
            id={`role-tab-${r}`}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls="auth-panel"
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(r)}
            className={`rounded-md border text-[14px] transition-colors ${
              active
                ? 'border-[#C9A46A] bg-[rgba(201,164,106,0.08)] text-[#C9A46A]'
                : 'border-transparent text-[#A39B8C] hover:text-[#F3EDE2]'
            }`}
          >
            {t.roles[r]}
          </button>
        );
      })}
    </div>
  );
}

interface FieldProps {
  id: string;
  label: ReactNode;
  error?: string;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Field({ id, label, error, hint, children, className = '' }: FieldProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[13px] text-[#A39B8C]">
        {label}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-[12.5px] text-[#A39B8C]">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-[13px] text-[#E07A5F]">
          {error}
        </p>
      )}
    </div>
  );
}

export const describedBy = (id: string, error?: string, hint?: boolean) =>
  error ? `${id}-error` : hint ? `${id}-hint` : undefined;

type InputProps = InputHTMLAttributes<HTMLInputElement> & { error?: string; hasHint?: boolean };

export const TextInput = forwardRef<HTMLInputElement, InputProps>(function TextInput(
  { error, hasHint, className = '', id, ...rest },
  ref,
) {
  return (
    <input
      ref={ref}
      id={id}
      aria-invalid={!!error}
      aria-describedby={describedBy(id ?? '', error, hasHint)}
      className={`${inputBase} ${borderFor(error)} ${className}`}
      {...rest}
    />
  );
});

export const PhoneInput = forwardRef<HTMLInputElement, Omit<InputProps, 'onChange'> & { onValue: (v: string) => void }>(
  function PhoneInput({ error, id, onValue, ...rest }, ref) {
    return (
      <div
        className={`flex h-12 w-full items-stretch overflow-hidden rounded-lg border bg-[#0E1420] transition-[border-color,box-shadow] focus-within:border-[#C9A46A] focus-within:shadow-[0_0_0_3px_rgba(201,164,106,0.15)] ${borderFor(error)}`}
      >
        <span
          aria-hidden
          className="flex select-none items-center border-r border-[rgba(243,237,226,0.12)] px-3.5 text-[15px] text-[#A39B8C]"
        >
          +91
        </span>
        <input
          ref={ref}
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          maxLength={10}
          aria-invalid={!!error}
          aria-describedby={describedBy(id ?? '', error)}
          placeholder={t.fields.mobilePlaceholder}
          onChange={(e) => onValue(e.target.value.replace(/\D/g, '').slice(0, 10))}
          className="h-full w-full bg-transparent px-3.5 text-[15px] tracking-wide text-[#F3EDE2] outline-none placeholder:text-[#A39B8C]/70 focus-visible:!outline-none"
          {...rest}
        />
      </div>
    );
  },
);

export function PasswordInput(props: InputProps) {
  const [show, setShow] = useState(false);
  const { error, id, className = '', hasHint, ...rest } = props;
  return (
    <div className="relative">
      <input
        id={id}
        type={show ? 'text' : 'password'}
        aria-invalid={!!error}
        aria-describedby={describedBy(id ?? '', error, hasHint)}
        className={`${inputBase} ${borderFor(error)} pr-12 ${className}`}
        {...rest}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? t.fields.hidePassword : t.fields.showPassword}
        aria-pressed={show}
        className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-[#A39B8C] transition-colors hover:text-[#F3EDE2]"
      >
        {show ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
      </button>
    </div>
  );
}

export function StrengthHints({ password, id }: { password: string; id: string }) {
  return (
    <ul id={id} className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px]" aria-label="Password requirements">
      {passwordChecks(password).map((c) => (
        <li key={c.label} className={`flex items-center gap-1.5 ${c.ok ? 'text-[#C9A46A]' : 'text-[#A39B8C]'}`}>
          <span
            aria-hidden
            className={`flex h-3.5 w-3.5 items-center justify-center rounded-full border ${
              c.ok ? 'border-[#C9A46A]' : 'border-[rgba(243,237,226,0.2)]'
            }`}
          >
            {c.ok && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
          </span>
          {c.label}
          <span className="sr-only">{c.ok ? ' met' : ' not met'}</span>
        </li>
      ))}
    </ul>
  );
}

export function SelectInput({
  error,
  id,
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement> & { error?: string }) {
  return (
    <div className="relative">
      <select
        id={id}
        aria-invalid={!!error}
        aria-describedby={describedBy(id ?? '', error)}
        className={`${inputBase} ${borderFor(error)} appearance-none pr-10 [&>option]:bg-[#0E1420]`}
        {...rest}
      >
        {children}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A39B8C]" />
    </div>
  );
}

export function Spinner() {
  return (
    <span
      aria-hidden
      className="nl-spin inline-block h-4 w-4 rounded-full border-2 border-[#0A0E16]/30 border-t-[#0A0E16]"
    />
  );
}

export function PrimaryButton({
  loading,
  loadingText,
  children,
  disabled,
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean; loadingText?: string }) {
  return (
    <button
      type="submit"
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`flex h-12 w-full items-center justify-center gap-2.5 rounded-lg bg-[#C9A46A] text-[15px] font-medium text-[#0A0E16] transition-colors hover:bg-[#D4B47E] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-[#C9A46A] ${className}`}
      {...rest}
    >
      {loading && <Spinner />}
      <span>{loading && loadingText ? loadingText : children}</span>
    </button>
  );
}

export function GoogleButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-12 w-full items-center justify-center gap-3 rounded-lg border border-[rgba(243,237,226,0.12)] bg-transparent text-[15px] text-[#F3EDE2] transition-colors hover:border-[rgba(243,237,226,0.24)] hover:bg-[rgba(243,237,226,0.03)]"
    >
      <svg aria-hidden width="18" height="18" viewBox="0 0 48 48">
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
        <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
      </svg>
      {t.google}
    </button>
  );
}

export function OrDivider() {
  return (
    <div className="my-6 flex items-center gap-3" role="separator">
      <span className="h-px flex-1 bg-[rgba(243,237,226,0.12)]" />
      <span className="text-[13px] text-[#A39B8C]">{t.or}</span>
      <span className="h-px flex-1 bg-[rgba(243,237,226,0.12)]" />
    </div>
  );
}

export const linkCls = 'text-[#C9A46A] underline-offset-4 hover:underline rounded-sm';
export const quietLinkCls = 'text-[#A39B8C] underline-offset-4 hover:text-[#F3EDE2] hover:underline rounded-sm';

export function TextButton({ children, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={`text-[14px] ${linkCls} disabled:opacity-50 ${className}`} {...rest}>
      {children}
    </button>
  );
}

export function Checkbox({
  id,
  checked,
  onChange,
  onBlur,
  error,
  children,
}: {
  id: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  onBlur?: () => void;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="flex items-start gap-3">
        <span className="relative mt-0.5 flex h-5 w-5 shrink-0">
          <input
            id={id}
            type="checkbox"
            checked={checked}
            onChange={(e) => onChange(e.target.checked)}
            onBlur={onBlur}
            aria-invalid={!!error}
            aria-describedby={error ? `${id}-error` : undefined}
            className={`peer h-5 w-5 cursor-pointer appearance-none rounded-[5px] border bg-[#0E1420] transition-colors checked:border-[#C9A46A] checked:bg-[#C9A46A] focus-visible:shadow-[0_0_0_3px_rgba(201,164,106,0.15)] ${borderFor(error)}`}
          />
          <Check aria-hidden className="pointer-events-none absolute inset-0 m-auto h-3.5 w-3.5 text-[#0A0E16] opacity-0 peer-checked:opacity-100" strokeWidth={3} />
        </span>
        <label htmlFor={id} className="cursor-pointer text-[13.5px] leading-relaxed text-[#A39B8C]">
          {children}
        </label>
      </div>
      {error && (
        <p id={`${id}-error`} className="ml-8 mt-1.5 text-[13px] text-[#E07A5F]">
          {error}
        </p>
      )}
    </div>
  );
}

export function ChipGroup({
  label,
  options,
  value,
  onChange,
  error,
  name,
}: {
  label: string;
  name: string;
  options: { id: string; label: string; dir?: 'ltr' | 'rtl'; lang?: string }[];
  value: string[];
  onChange: (v: string[]) => void;
  error?: string;
}) {
  const gid = useId();
  return (
    <fieldset aria-describedby={error ? `${name}-error` : undefined}>
      <legend id={gid} className="mb-2 block text-[13px] text-[#A39B8C]">
        {label}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value.includes(o.id);
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? value.filter((v) => v !== o.id) : [...value, o.id])}
              className={`h-9 rounded-full border px-3.5 text-[13.5px] transition-colors ${
                on
                  ? 'border-[#C9A46A] bg-[rgba(201,164,106,0.08)] text-[#C9A46A]'
                  : 'border-[rgba(243,237,226,0.12)] text-[#A39B8C] hover:text-[#F3EDE2]'
              }`}
            >
              <span dir={o.dir} lang={o.lang}>
                {o.label}
              </span>
            </button>
          );
        })}
      </div>
      {error && (
        <p id={`${name}-error`} className="mt-1.5 text-[13px] text-[#E07A5F]">
          {error}
        </p>
      )}
    </fieldset>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div role="alert" className="mb-4 rounded-lg border border-[#E07A5F]/40 bg-[#E07A5F]/[0.07] px-3.5 py-3 text-[13.5px] text-[#F0B3A3]">
      {message}
    </div>
  );
}
