'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api, ApiError } from '@/lib/api';
import { useT } from '@/lib/i18n/locale';
import { AuthShell } from './AuthShell';
import { AuthHeading, Field, FormError, PasswordInput, PrimaryButton, StrengthHints, linkCls } from './controls';
import { Notice } from '@/components/primitives/Notice';

const STRONG = (p: string) => p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p);

/** Landing page for the emailed link: choose a new password. It does not sign the advocate in. */
export function ResetPasswordView() {
  const t = useT();
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const busy = useRef(false);

  // Take the token out of the address bar so it is not kept in history or sent in a Referer header.
  useEffect(() => {
    setToken(new URLSearchParams(window.location.search).get('token'));
    window.history.replaceState(null, '', window.location.pathname);
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy.current || !token) return;
    const found: typeof errors = {};
    if (!STRONG(password)) found.password = t('Use at least 8 characters, with a letter and a number.');
    if (confirm !== password) found.confirm = t('The two passwords do not match.');
    setErrors(found);
    if (Object.keys(found).length) return;
    busy.current = true;
    setLoading(true);
    setFormError(null);
    try {
      await api.resetPassword(token, password);
      setDone(true);
    } catch (err) {
      setFormError(
        err instanceof ApiError && err.code === 'invalid_token'
          ? t('This reset link is invalid or has expired. Please request a new one.')
          : err instanceof ApiError && err.code === 'network_error'
            ? t('Could not reach NyayLink. Check your connection and try again.')
            : err instanceof ApiError && err.code === 'validation_error'
              ? t('Use at least 8 characters, with a letter and a number.')
              : t('Something went wrong. Please try again.'),
      );
    } finally {
      setLoading(false);
      busy.current = false;
    }
  };

  return (
    <AuthShell>
      <AuthHeading title={t('Choose a new password')} />
      {token === undefined ? (
        <div className="h-40" aria-busy="true" />
      ) : done ? (
        <div className="nl-fade-in space-y-5">
          <Notice tone="success" role="status">
            {t('Your password has been changed. You have been signed out everywhere; sign in with the new password.')}
          </Notice>
          <Link href="/login?role=advocate" className="block text-center text-small">
            <span className={linkCls}>{t('Go to sign in')}</span>
          </Link>
        </div>
      ) : !token ? (
        <div className="space-y-5">
          <Notice tone="danger">{t('This reset link is incomplete. Please request a new one.')}</Notice>
          <p className="text-center text-small"><Link href="/forgot-password" className={linkCls}>{t('Request a new link')}</Link></p>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="nl-fade-in space-y-5">
          <FormError message={formError} />
          {formError && (
            <p className="text-center text-small"><Link href="/forgot-password" className={linkCls}>{t('Request a new link')}</Link></p>
          )}
          <Field id="reset-password" label={t('New password')} error={errors.password}>
            <PasswordInput id="reset-password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
            <StrengthHints id="reset-strength" password={password} />
          </Field>
          <Field id="reset-confirm" label={t('Confirm new password')} error={errors.confirm}>
            <PasswordInput id="reset-confirm" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={errors.confirm} />
          </Field>
          <PrimaryButton loading={loading} loadingText={t('Saving')}>{t('Change password')}</PrimaryButton>
        </form>
      )}
    </AuthShell>
  );
}
