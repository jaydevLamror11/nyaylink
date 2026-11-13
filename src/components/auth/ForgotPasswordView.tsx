'use client';

import Link from 'next/link';
import { useRef, useState, type FormEvent } from 'react';
import { api, ApiError } from '@/lib/api';
import { useT } from '@/lib/i18n/locale';
import { AuthShell } from './AuthShell';
import { AuthHeading, Field, FormError, PrimaryButton, TextInput, linkCls } from './controls';
import { Notice } from '@/components/primitives/Notice';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Advocates ask for a reset link by email. The answer never says whether the address has an account. */
export function ForgotPasswordView() {
  const t = useT();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const busy = useRef(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy.current) return;
    if (!EMAIL.test(email.trim())) return setError(t('Enter a valid email address.'));
    setError(undefined);
    busy.current = true;
    setLoading(true);
    setFormError(null);
    try {
      await api.forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      setFormError(
        err instanceof ApiError && err.code === 'email_unavailable'
          ? err.message
          : err instanceof ApiError && err.code === 'network_error'
            ? t('Could not reach NyayLink. Check your connection and try again.')
            : t('Something went wrong. Please try again.'),
      );
    } finally {
      setLoading(false);
      busy.current = false;
    }
  };

  return (
    <AuthShell>
      <AuthHeading title={t('Reset your password')} subtitle={t('For advocate accounts. Clients sign in with a one-time code and have no password.')} />
      {sent ? (
        <div className="nl-fade-in space-y-5">
          <Notice tone="success" role="status">
            {t('If an advocate account exists for that email, we have sent a link to reset the password. The link works for 30 minutes.')}
          </Notice>
          <p className="text-center text-small">
            <Link href="/login?role=advocate" className={linkCls}>{t('Back to sign in')}</Link>
          </p>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="nl-fade-in space-y-5">
          <FormError message={formError} />
          <Field id="forgot-email" label={t('Email')} error={error}>
            <TextInput id="forgot-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
          </Field>
          <PrimaryButton loading={loading} loadingText={t('Sending')}>{t('Send reset link')}</PrimaryButton>
          <p className="text-center text-small">
            <Link href="/login?role=advocate" className={linkCls}>{t('Back to sign in')}</Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
