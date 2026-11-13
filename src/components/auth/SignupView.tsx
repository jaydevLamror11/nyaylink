'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useRef, useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import { homeForRole, safeNext } from '@/lib/auth/redirect';
import { useAuthT } from '@/lib/i18n/auth';
import { LANGUAGE_OPTIONS } from '@/lib/language-options';
import { useAuthSchemas } from '@/lib/validation/auth';
import { AdvocateSignup } from './AdvocateSignup';
import { GoogleSignIn } from './GoogleSignIn';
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
  TextInput,
  linkCls,
} from './controls';
import { OtpStep } from './OtpStep';
import { useAuthForm } from './use-auth-form';
import { useRoleParam } from './use-role-param';
import { useErrorText } from '@/lib/i18n/use-error-text';

export function SignupView() {
  const t = useAuthT();
  const { clientSignupSchema } = useAuthSchemas();
  const { role, next, setRole, withParams } = useRoleParam();
  const [advDirty, setAdvDirty] = useState(false);
  const [advStep, setAdvStep] = useState<1 | 2>(1);
  const stepLabel = advStep === 1 ? t.signup.step1 : t.signup.step2;

  const client = useAuthForm(clientSignupSchema, { name: '', phone: '', language: 'hi-IN', terms: false });
  const clientDirty = !!(client.values.name || client.values.phone);
  const dirty = role === 'advocate' ? advDirty : clientDirty;

  const switchRole = (r: typeof role) => {
    if (r === role) return;
    if (dirty && !window.confirm(t.signup.unsaved)) return;
    setRole(r);
  };

  return (
    <AuthShell wide={role === 'advocate'} dirty={dirty}>
      <AuthHeading
        title={t.signup.heading}
        subtitle={role === 'advocate' ? <span aria-live="polite">{stepLabel}</span> : t.signup.clientSubtitle}
      />
      <RoleToggle value={role} onChange={switchRole} />
      <div id="auth-panel" role="tabpanel" aria-labelledby={`role-tab-${role}`}>
        {role === 'client' ? (
          <ClientSignup form={client} next={next} />
        ) : (
          <AdvocateSignup onDirtyChange={setAdvDirty} onStep={setAdvStep} next={next} />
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

function ClientSignup({ form, next }: { form: ClientForm; next: string | null }) {
  const t = useAuthT();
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
    await api.signUpClient({ name: values.name, phone: values.phone, language: values.language });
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
      <GoogleSignIn role="client" onDone={(session) => router.push(safeNext(next, homeForRole(session.role)))} />
    </form>
  );
}
