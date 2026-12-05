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
  PrimaryButton,
  RoleToggle,
  SelectInput,
  TextButton,
  TextInput,
  linkCls,
} from './controls';
import { useAuthForm } from './use-auth-form';
import { useRoleParam } from './use-role-param';
import { useErrorText } from '@/lib/i18n/use-error-text';
import { Notice } from '@/components/primitives/Notice';
import { Button } from '@/components/primitives/Button';
import { startPitchDemo } from '@/lib/api/mock';
import { PITCH_DEMO_ENABLED } from '@/lib/api/pitch-demo';

export function SignupView() {
  const t = useAuthT();
  const tr = useT();
  const router = useRouter();
  const { googleClientSignupSchema } = useAuthSchemas();
  const { role, next, setRole, withParams } = useRoleParam();
  const [advDirty, setAdvDirty] = useState(false);
  const [advStep, setAdvStep] = useState<1 | 2>(1);
  const [googleOnboarding, setGoogleOnboarding] = useState<GoogleOnboarding | null>(null);
  const [mismatchedSession, setMismatchedSession] = useState<Session | null>(null);
  const [demoError, setDemoError] = useState(false);
  const openDemo = (role: 'client' | 'advocate') => {
    try {
      startPitchDemo(role);
    } catch {
      setDemoError(true);
      return;
    }
    router.push(role === 'client' ? '/discover' : '/dashboard');
  };
  const stepLabel = advStep === 1 ? t.signup.step1 : t.signup.step2;

  const client = useAuthForm(googleClientSignupSchema, { name: '', language: 'hi-IN', terms: false });
  const clientDirty = !!googleOnboarding && !!client.values.name;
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
        subtitle={
          activeRole === 'advocate'
            ? googleOnboarding
              ? <span aria-live="polite">{stepLabel}</span>
              : t.signup.clientSubtitle
            : t.signup.clientSubtitle
        }
      />
      {!googleOnboarding && <RoleToggle value={role} onChange={switchRole} />}
      <div id="auth-panel" role="tabpanel" aria-labelledby={`role-tab-${activeRole}`}>
        {mismatchedSession && <GoogleRoleMismatchNotice session={mismatchedSession} next={next} />}
        {activeRole === 'client' ? (
          <ClientGoogleSignup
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
        {PITCH_DEMO_ENABLED && !googleOnboarding && (
          <section aria-label="Try the demo" className="mt-7 border-t border-line pt-5">
            <p className="mb-3 text-small text-muted">Open one role per tab in the same browser to show both sides of a booking.</p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={() => openDemo('client')}>Demo client</Button>
              <Button size="sm" variant="secondary" onClick={() => openDemo('advocate')}>Demo lawyer</Button>
            </div>
            {demoError && <p role="alert" className="mt-2 text-small text-danger-deep">Allow browser storage to open a demo account.</p>}
          </section>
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

export type GoogleClientForm = ReturnType<typeof useAuthForm<{ name: string; language: string; terms: boolean }>>;

export function ClientGoogleSignup({
  form,
  next,
  googleOnboarding,
  onCancelGoogle,
  onGoogleDone,
}: {
  form: GoogleClientForm;
  next: string | null;
  googleOnboarding?: GoogleOnboarding | null;
  onCancelGoogle?: () => void;
  onGoogleDone?: (result: GoogleSignInResult) => void;
}) {
  const t = useAuthT();
  const tr = useT();
  const errorText = useErrorText();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const busy = useRef(false);
  const { values, errors, set, blur } = form;
  const languageOptions = useMemo(() => LANGUAGE_OPTIONS, []);

  if (!googleOnboarding) {
    return (
      <div className="nl-fade-in space-y-5">
        <p className="text-small text-muted">
          {tr('Continue with Google to create your NyayLink account. No mobile number is required to sign up.')}
        </p>
        {onGoogleDone && <GoogleSignIn role="client" showDivider={false} onDone={onGoogleDone} />}
      </div>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy.current || !form.validateAll('su')) return;
    busy.current = true;
    setLoading(true);
    setFormError(null);
    try {
      await api.completeGoogleClientSignup({
        onboardingToken: googleOnboarding.token,
        name: values.name,
        language: values.language,
      });
      router.push(safeNext(next, '/account'));
    } catch (err) {
      setFormError(errorText(err, t.errors.generic));
      setLoading(false);
      busy.current = false;
    }
  };

  return (
    <form onSubmit={submit} noValidate className="nl-fade-in space-y-5">
      <FormError message={formError} />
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
      <PrimaryButton loading={loading} loadingText={tr('Creating account…')}>
        {tr('Create account')}
      </PrimaryButton>
    </form>
  );
}
