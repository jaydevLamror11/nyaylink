'use client';

import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from 'react';
import { api, ApiError, USE_MOCKS, type Role, type VerifyOtpResult } from '@/lib/api';
import { useAuthT } from '@/lib/i18n/auth';
import { FormError, PrimaryButton, TextButton, borderFor, quietLinkCls } from './controls';

const LENGTH = 6;
const RESEND_SECONDS = 30;

export const maskPhone = (p: string) => `+91 XXXXX X${p.slice(-4)}`;

interface OtpStepProps {
  phone: string;
  role: Role;
  onVerified: (result: VerifyOtpResult) => Promise<void> | void;
  onChangeNumber: () => void;
}

export function OtpStep({ phone, role, onVerified, onChangeNumber }: OtpStepProps) {
  const t = useAuthT();
  const [digits, setDigits] = useState<string[]>(Array(LENGTH).fill(''));
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [seconds, setSeconds] = useState(RESEND_SECONDS);
  const [resending, setResending] = useState(false);
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const busy = useRef(false);

  useEffect(() => {
    refs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (seconds <= 0) return;
    const id = window.setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [seconds]);

  const focusAt = (i: number) => refs.current[Math.max(0, Math.min(LENGTH - 1, i))]?.focus();

  const fill = (start: number, chars: string) => {
    const next = [...digits];
    let i = start;
    for (const c of chars) {
      if (i >= LENGTH) break;
      next[i++] = c;
    }
    setDigits(next);
    setFieldError(undefined);
    focusAt(i >= LENGTH ? LENGTH - 1 : i);
  };

  const onInput = (i: number, raw: string) => {
    const clean = raw.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[i] = '';
      setDigits(next);
      return;
    }
    // Autofill (autocomplete=one-time-code) may deliver all digits into one box.
    fill(clean.length > 1 ? 0 : i, clean.length > 1 ? clean : clean);
  };

  const onKeyDown = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      const next = [...digits];
      if (next[i]) {
        next[i] = '';
        setDigits(next);
      } else if (i > 0) {
        next[i - 1] = '';
        setDigits(next);
        focusAt(i - 1);
      }
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      focusAt(i - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      focusAt(i + 1);
    }
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, LENGTH);
    if (!text) return;
    e.preventDefault();
    fill(0, text);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy.current) return;
    const code = digits.join('');
    if (code.length !== LENGTH) {
      setFieldError(t.errors.otp);
      focusAt(digits.findIndex((d) => !d));
      return;
    }
    busy.current = true;
    setLoading(true);
    setError(null);
    try {
      const result = await api.verifyOtp(phone, code);
      await onVerified(result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.errors.generic);
      setLoading(false);
      busy.current = false;
    }
  };

  const resend = async () => {
    setResending(true);
    setError(null);
    try {
      await api.requestOtp(phone, role);
      setDigits(Array(LENGTH).fill(''));
      setSeconds(RESEND_SECONDS);
      focusAt(0);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.errors.generic);
    } finally {
      setResending(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="nl-fade-in">
      <p className="mb-5 text-[15px] text-[#6A6154]">{t.otp.sentTo(maskPhone(phone))}</p>
      <FormError message={error} />
      <fieldset aria-describedby={fieldError ? 'otp-error' : USE_MOCKS ? 'otp-demo' : undefined}>
        <legend className="sr-only">{t.otp.heading}</legend>
        <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => {
                refs.current[i] = el;
              }}
              value={d}
              onChange={(e) => onInput(i, e.target.value)}
              onKeyDown={(e) => onKeyDown(i, e)}
              onPaste={onPaste}
              onFocus={(e) => e.target.select()}
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete={i === 0 ? 'one-time-code' : 'off'}
              maxLength={i === 0 ? LENGTH : 1}
              aria-label={t.otp.digit(i + 1)}
              aria-invalid={!!fieldError}
              className={`h-14 w-full rounded-lg border bg-[#F4EEE2] text-center font-playfair text-[24px] text-[#1F1A12] outline-none transition-[border-color,box-shadow] focus:border-[#8F6A2A] focus:shadow-[0_0_0_3px_rgba(143,106,42,0.15)] focus-visible:!outline-none ${
                d ? 'border-[rgba(143,106,42,0.45)]' : borderFor(fieldError)
              }`}
            />
          ))}
        </div>
      </fieldset>
      {fieldError && (
        <p id="otp-error" className="mt-2 text-[13px] text-[#B4452B]">
          {fieldError}
        </p>
      )}
      {USE_MOCKS && (
        <p id="otp-demo" className="mt-2.5 text-[12.5px] text-[#6A6154]">
          {t.otp.demo}
        </p>
      )}

      <PrimaryButton className="mt-6" loading={loading} loadingText={t.otp.verifying}>
        {t.otp.verify}
      </PrimaryButton>

      <div className="mt-5 flex items-center justify-between text-[14px]">
        <TextButton onClick={onChangeNumber}>{t.otp.change}</TextButton>
        {seconds > 0 ? (
          <span className="text-[#6A6154]" aria-live="off">
            {t.otp.resendIn(seconds)}
          </span>
        ) : (
          <button type="button" onClick={resend} disabled={resending} className={`${quietLinkCls} text-[#8F6A2A] disabled:opacity-50`}>
            {t.otp.resend}
          </button>
        )}
      </div>
    </form>
  );
}
