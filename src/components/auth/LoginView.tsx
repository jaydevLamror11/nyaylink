'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';
import { api, ApiError, USE_MOCKS, type AppRole, type Role, type VerifyOtpResult } from '@/lib/api';
import { safeNext } from '@/lib/auth/redirect';
import { useAuthT } from '@/lib/i18n/auth';
import { useAuthSchemas } from '@/lib/validation/auth';
import { AuthShell } from './AuthShell';
import {
  AuthHeading,
  Field,
  FormError,
  GoogleButton,
  OrDivider,
  PasswordInput,
  PhoneInput,
  PrimaryButton,
  RoleToggle,
  TextButton,
  TextInput,
  linkCls,
  quietLinkCls,
} from './controls';
import { OtpStep } from './OtpStep';
import { toast } from './toast';
import { useAuthForm } from './use-auth-form';
import { useRoleParam } from './use-role-param';

type Stage = 'form' | 'otp';

export function LoginView() {
  const t = useAuthT();
  const { advocateLoginSchema, phoneLoginSchema } = useAuthSchemas();
  const { role, next, setRole, withParams } = useRoleParam();
  const router = useRouter();
  const [stage, setStage] = useState<Stage>('form');
  const [advocateMethod, setAdvocateMethod] = useState<'password' | 'otp'>('password');
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);
  const [announce, setAnnounce] = useState('');

  const phoneForm = useAuthForm(phoneLoginSchema, { phone: '' });
  const emailForm = useAuthForm(advocateLoginSchema, { email: '', password: '' });

  const usingOtp = role === 'client' || advocateMethod === 'otp';
  const done = (r: Role) => router.push(safeNext(next, r === 'advocate' ? '/dashboard' : '/account'));

  const switchRole = (r: AppRole) => {
    setRole(r);
    setStage('form');
    setFormError(null);
  };

  const sendOtp = async (e: FormEvent) => {
    e.preventDefault();
    if (busy.current || !phoneForm.validateAll('login')) return;
    busy.current = true;
    setLoading(true);
    setFormError(null);
    try {
      await api.requestOtp(phoneForm.values.phone, role);
      setStage('otp');
      setAnnounce(t.otp.announce);
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : t.errors.generic);
    } finally {
      setLoading(false);
      busy.current = false;
    }
  };

  const onVerified = async (result: VerifyOtpResult) => {
    if (result.session) return done(result.session.role);
    // New number on client login: complete a minimal profile via signup, keeping the number.
    await api.signUpClient({ name: 'NyayLink user', phone: phoneForm.values.phone, language: 'en-IN' });
    done('client');
  };

  const signIn = async (e: FormEvent) => {
    e.preventDefault();
    if (busy.current || !emailForm.validateAll('login')) return;
    busy.current = true;
    setLoading(true);
    setFormError(null);
    try {
      await api.signInAdvocate(emailForm.values.email, emailForm.values.password);
      done('advocate');
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : t.errors.generic);
      setLoading(false);
      busy.current = false;
    }
  };

  return (
    <AuthShell>
      <AuthHeading title={t.login.heading} subtitle={t.login.subtitle} />
      <RoleToggle value={role} onChange={switchRole} />
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      <div id="auth-panel" role="tabpanel" aria-labelledby={`role-tab-${role}`}>
        {stage === 'otp' && usingOtp ? (
          <OtpStep
            key={phoneForm.values.phone + role}
            phone={phoneForm.values.phone}
            role={role}
            onVerified={onVerified}
            onChangeNumber={() => {
              setStage('form');
              setAnnounce('');
              requestAnimationFrame(() => document.getElementById('login-phone')?.focus());
            }}
          />
        ) : usingOtp ? (
          <form key={`phone-${role}`} onSubmit={sendOtp} noValidate className="nl-fade-in">
            <FormError message={formError} />
            <Field id="login-phone" label={t.fields.mobile} error={phoneForm.errors.phone}>
              <PhoneInput
                id="login-phone"
                value={phoneForm.values.phone}
                onValue={(v) => phoneForm.set('phone', v)}
                onBlur={() => phoneForm.blur('phone')}
                error={phoneForm.errors.phone}
              />
            </Field>
            <PrimaryButton className="mt-6" loading={loading} loadingText={t.login.sendingOtp}>
              {t.login.sendOtp}
            </PrimaryButton>
            {role === 'advocate' && (
              <div className="mt-4 text-center">
                <TextButton onClick={() => { setAdvocateMethod('password'); setFormError(null); }}>{t.login.useEmail}</TextButton>
              </div>
            )}
          </form>
        ) : (
          <form key="email" onSubmit={signIn} noValidate className="nl-fade-in space-y-5">
            <FormError message={formError} />
            <Field id="login-email" label={t.fields.email} error={emailForm.errors.email}>
              <TextInput
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder={t.fields.emailPlaceholder}
                value={emailForm.values.email}
                onChange={(e) => emailForm.set('email', e.target.value)}
                onBlur={() => emailForm.blur('email')}
                error={emailForm.errors.email}
              />
            </Field>
            <div>
              <Field id="login-password" label={t.fields.password} error={emailForm.errors.password}>
                <PasswordInput
                  id="login-password"
                  autoComplete="current-password"
                  value={emailForm.values.password}
                  onChange={(e) => emailForm.set('password', e.target.value)}
                  onBlur={() => emailForm.blur('password')}
                  error={emailForm.errors.password}
                />
              </Field>
              <div className="mt-2 text-right">
                <TextButton className="text-caption" onClick={() => toast(t.toasts.reset)}>
                  {t.login.forgot}
                </TextButton>
              </div>
            </div>
            <PrimaryButton loading={loading} loadingText={t.login.signingIn}>
              {t.login.signIn}
            </PrimaryButton>
            <div className="text-center">
              <TextButton onClick={() => { setAdvocateMethod('otp'); setFormError(null); }}>{t.login.useOtp}</TextButton>
            </div>
            {USE_MOCKS && <p className="text-center text-caption text-muted">{t.login.demoAdvocateHint}</p>}
          </form>
        )}

        {!(stage === 'otp' && usingOtp) && (
          <>
            <OrDivider />
            <GoogleButton onClick={() => toast(t.toasts.google)} />
          </>
        )}

        <div className="mt-7 space-y-3 text-center text-small text-muted">
          {role === 'client' ? (
            <>
              <p>
                {t.login.noAccount}{' '}
                <Link href={withParams('/signup')} className={linkCls}>
                  {t.login.signUp}
                </Link>
              </p>
              <p>
                <Link href="/ask" className={quietLinkCls}>
                  {t.login.withoutAccount}
                </Link>
              </p>
            </>
          ) : (
            <p>
              {t.login.newAdvocate}{' '}
              <Link href={withParams('/signup')} className={linkCls}>
                {t.login.createAccount}
              </Link>
            </p>
          )}
        </div>
      </div>
    </AuthShell>
  );
}
