'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useRef, useState, type FormEvent } from 'react';
import { api, type GoogleOnboarding, type GoogleSignInResult, type Session } from '@/lib/api';
import { homeForRole, safeNext } from '@/lib/auth/redirect';
import { useAuthT } from '@/lib/i18n/auth';
import { LANGUAGE_OPTIONS } from '@/lib/language-options';
import { useT } from '@/lib/i18n/locale';
import { useAuthSchemas } from '@/lib/validation/auth';
import { AdvocateSignup } from './AdvocateSignup';
import { GoogleRoleMismatchNotice, GoogleSignIn } from './GoogleSignIn';
import { AuthShell } from './AuthShell';
import {
  AuthHeading,
  Checkbox,
  Field,
  FormError,
  PhoneInput,
  PrimaryButton,
  RoleToggle,
  SelectInput,
  TextButton,
  TextInput,
  linkCls,
} from './controls';
import { OtpStep } from './OtpStep';
import { useAuthForm } from './use-auth-form';
import { useRoleParam } from './use-role-param';
import { useErrorText } from '@/lib/i18n/use-error-text';
import { Notice } from '@/components/primitives/Notice';

export function SignupView() {
  const t = useAuthT();
  const tr = useT();
  const router = useRouter();
  const { clientSignupSchema } = useAuthSchemas();
  const { role, next, setRole, withParams } = useRoleParam();
  const [advDirty, setAdvDirty] = useState(false);
  const [advStep, setAdvStep] = useState<1 | 2>(1);
  const [googleOnboarding, setGoogleOnboarding] = useState<GoogleOnboarding | null>(null);
  const [mismatchedSession, setMismatchedSession] = useState<Session | null>(null);
  const stepLabel = advStep === 1 ? t.signup.step1 : t.signup.step2;

  const client = useAuthForm(clientSignupSchema, { name: '', phone: '', language: 'hi-IN', terms: false });
  const clientDirty = !!(client.values.name || client.values.phone);
  const dirty = role === 'advocate' ? advDirty : clientDirty;

  const switchRole = (r: typeof role) => {
    if (r === role) return;
    if (dirty && !window.confirm(t.signup.unsaved)) return;
    setGoogleOnboarding(null);
    setMismatchedSession(null);
    setRole(r);
  };

  const handleGoogleResult = (result: GoogleSignInResult) => {
    setMismatchedSession(null);
    if (result.status === 'onboarding_required') {
      setGoogleOnboarding(result.onboarding);
      if (result.onboarding.role === 'client') {
        client.set('name', result.onboarding.name);
      }
      return;
    }
    if (result.session.role !== role && result.session.role !== 'admin') {
      setMismatchedSession(result.session);
      return;
    }
    router.push(safeNext(next, homeForRole(result.session.role)));
  };

  const activeRole = googleOnboarding?.role ?? role;

  return (
    <AuthShell wide={activeRole === 'advocate'} dirty={dirty}>
      <AuthHeading
        title={googleOnboarding ? tr('Complete your profile') : t.signup.heading}
        subtitle={activeRole === 'advocate' ? <span aria-live="polite">{stepLabel}</span> : t.signup.clientSubtitle}
      />
      {!googleOnboarding && <RoleToggle value={role} onChange={switchRole} />}
      <div id="auth-panel" role="tabpanel" aria-labelledby={`role-tab-${activeRole}`}>
        {mismatchedSession && <GoogleRoleMismatchNotice session={mismatchedSession} next={next} />}
        {activeRole === 'client' ? (
          <ClientSignup
            form={client}
            next={next}
            googleOnboarding={googleOnboarding}
            onCancelGoogle={() => setGoogleOnboarding(null)}
            onGoogleDone={handleGoogleResult}
          />
        ) : (
          <AdvocateSignup
            key={googleOnboarding?.token ?? 'standard'}
            onDirtyChange={setAdvDirty}
            onStep={setAdvStep}
            next={next}
            googleOnboarding={googleOnboarding}
            onCancelGoogle={() => setGoogleOnboarding(null)}
            onGoogleDone={handleGoogleResult}
          />
        )}
        <p className="mt-7 text-center text-small text-muted">
          {t.signup.haveAccount}{' '}
          <Link href={withParams('/login')} className={linkCls}>
            {t.signup.signIn}
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

type ClientForm = ReturnType<typeof useAuthForm<{ name: string; phone: string; language: string; terms: boolean }>>;

export function ClientSignup({
  form,
  next,
  googleOnboarding,
  onCancelGoogle,
  onGoogleDone,
}: {
  form: ClientForm;
  next: string | null;
  googleOnboarding?: GoogleOnboarding | null;
  onCancelGoogle?: () => void;
  onGoogleDone?: (result: GoogleSignInResult) => void;
}) {
  const t = useAuthT();
  const tr = useT();
  const errorText = useErrorText();
  const router = useRouter();
  const [stage, setStage] = useState<'form' | 'otp'>('form');
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [announce, setAnnounce] = useState('');
  const busy = useRef(false);
  const { values, errors, set, blur } = form;
  const languageOptions = useMemo(() => LANGUAGE_OPTIONS, []);

  const sendOtp = async (e: FormEvent) => {
    e.preventDefault();
    if (busy.current || !form.validateAll('su')) return;
    busy.current = true;
    setLoading(true);
    setFormError(null);
    try {
      await api.requestOtp(values.phone, 'client');
      setStage('otp');
      setAnnounce(t.otp.announce);
    } catch (err) {
      setFormError(errorText(err, t.errors.generic));
    } finally {
      setLoading(false);
      busy.current = false;
    }
  };

  const onVerified = async () => {
    if (googleOnboarding) {
      await api.completeGoogleClientSignup({
        onboardingToken: googleOnboarding.token,
        name: values.name,
        phone: values.phone,
        language: values.language,
      });
    } else {
      await api.signUpClient({ name: values.name, phone: values.phone, language: values.language });
    }
    router.push(safeNext(next, '/account'));
  };

  if (stage === 'otp') {
    return (
      <>
        <p className="sr-only" aria-live="polite">{announce}</p>
        <OtpStep
          phone={values.phone}
          role="client"
          onVerified={onVerified}
          onChangeNumber={() => {
            setStage('form');
            requestAnimationFrame(() => document.getElementById('su-phone')?.focus());
          }}
        />
      </>
    );
  }

  return (
    <form onSubmit={sendOtp} noValidate className="nl-fade-in space-y-5">
      <FormError message={formError} />
      {googleOnboarding && (
        <Notice tone="info">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {tr('Verified Google account')}: <strong className="font-medium text-ink">{googleOnboarding.email}</strong>
            </span>
            {onCancelGoogle && (
              <TextButton onClick={onCancelGoogle} className="text-caption">
                {tr('Cancel')}
              </TextButton>
            )}
          </div>
        </Notice>
      )}
      <Field id="su-name" label={t.fields.fullName} error={errors.name}>
        <TextInput
          id="su-name"
          autoComplete="name"
          value={values.name}
          onChange={(e) => set('name', e.target.value)}
          onBlur={() => blur('name')}
          error={errors.name}
        />
      </Field>
      <Field id="su-phone" label={t.fields.mobile} error={errors.phone}>
        <PhoneInput
          id="su-phone"
          value={values.phone}
          onValue={(v) => set('phone', v)}
          onBlur={() => blur('phone')}
          error={errors.phone}
        />
      </Field>
      <Field id="su-language" label={t.fields.language} error={errors.language}>
        <SelectInput
          id="su-language"
          value={values.language}
          onChange={(e) => set('language', e.target.value)}
          onBlur={() => blur('language')}
          error={errors.language}
        >
          {languageOptions.map((l) => (
            <option key={l.code} value={l.code} lang={l.code}>
              {l.label}
            </option>
          ))}
        </SelectInput>
      </Field>
      <Checkbox id="su-terms" checked={values.terms} onChange={(v) => set('terms', v)} onBlur={() => blur('terms')} error={errors.terms}>
        {t.signup.agreePrefix}{' '}
        <a href="/terms" target="_blank" rel="noopener noreferrer" className={linkCls}>{t.signup.terms}</a>{' '}
        {t.signup.and}{' '}
        <a href="/privacy" target="_blank" rel="noopener noreferrer" className={linkCls}>{t.signup.privacy}</a>
      </Checkbox>
      <PrimaryButton loading={loading} loadingText={t.login.sendingOtp}>
        {t.login.sendOtp}
      </PrimaryButton>
      {!googleOnboarding && onGoogleDone && <GoogleSignIn role="client" onDone={onGoogleDone} />}
    </form>
  );
}
