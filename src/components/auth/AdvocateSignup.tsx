'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api, ApiError } from '@/lib/api';
import { safeNext } from '@/lib/auth/redirect';
import { BAR_COUNCILS } from '@/lib/constants/bar-councils';
import { CONSULTATION_MODES, PRACTICE_AREAS } from '@/lib/constants/practice-areas';
import { useAuthT } from '@/lib/i18n/auth';
import { LANGUAGE_OPTIONS } from '@/lib/language-options';
import { useT } from '@/lib/i18n/locale';
import { CURRENT_YEAR, useAuthSchemas } from '@/lib/validation/auth';
import {
  Checkbox,
  ChipGroup,
  Field,
  FormError,
  linkCls,
  PasswordInput,
  PhoneInput,
  PrimaryButton,
  SelectInput,
  StrengthHints,
  TextButton,
  TextInput,
} from './controls';
import { useAuthForm } from './use-auth-form';

export const DASHBOARD_BANNER_KEY = 'nyaylink:mock:dashboard-banner';

interface Props {
  next: string | null;
  onDirtyChange: (dirty: boolean) => void;
  onStep: (step: 1 | 2) => void;
}

export function AdvocateSignup({ next, onDirtyChange, onStep }: Props) {
  const t = useAuthT();
  const tr = useT();
  const { advocateStep1Schema, advocateStep2Schema } = useAuthSchemas();
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const busy = useRef(false);

  const s1 = useAuthForm(advocateStep1Schema, {
    name: '', phone: '', barCouncil: '', enrollmentNumber: '', enrollmentYear: '', email: '',
  });
  const s2 = useAuthForm(advocateStep2Schema, {
    city: '', practiceAreas: [] as string[], languages: [] as string[], fee: '', modes: [] as string[],
    password: '', confirmPassword: '', declaration: false, terms: false,
  });

  const dirty =
    Object.values(s1.values).some((v) => v !== '') ||
    !!s2.values.city || s2.values.practiceAreas.length > 0 || !!s2.values.password;
  const submitted = useRef(false);
  const onDirtyRef = useRef(onDirtyChange);
  onDirtyRef.current = onDirtyChange;
  useEffect(() => {
    onDirtyRef.current(dirty && !submitted.current);
  }, [dirty]);

  const onStepRef = useRef(onStep);
  onStepRef.current = onStep;
  useEffect(() => {
    onStepRef.current(step);
    requestAnimationFrame(() => document.getElementById(step === 1 ? 'adv-name' : 'adv-city')?.focus());
  }, [step]);

  const toStep2 = (e: FormEvent) => {
    e.preventDefault();
    if (s1.validateAll('adv')) {
      setFormError(null);
      setStep(2);
    }
  };

  const create = async (e: FormEvent) => {
    e.preventDefault();
    if (busy.current || !s2.validateAll('adv')) return;
    busy.current = true;
    setLoading(true);
    setFormError(null);
    try {
      // Explicit field mapping: confirmPassword and declaration never reach the API,
      // and the mock stores only a SHA-256 hash of the password.
      await api.signUpAdvocate({
        name: s1.values.name,
        phone: s1.values.phone,
        email: s1.values.email,
        barCouncil: s1.values.barCouncil,
        enrollmentNumber: s1.values.enrollmentNumber,
        enrollmentYear: Number(s1.values.enrollmentYear),
        city: s2.values.city,
        practiceAreas: s2.values.practiceAreas,
        languages: s2.values.languages,
        feeInr: Number(s2.values.fee),
        modes: s2.values.modes,
        password: s2.values.password,
      });
      submitted.current = true;
      onDirtyRef.current(false);
      window.sessionStorage.setItem(DASHBOARD_BANNER_KEY, '1');
      router.push(safeNext(next && next.startsWith('/dashboard') ? next : null, '/dashboard'));
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : t.errors.generic);
      if (err instanceof ApiError && (err.code === 'email_taken' || err.code === 'phone_taken')) setStep(1);
      setLoading(false);
      busy.current = false;
    }
  };

  return (
    <div>
      <div className="-mt-2 mb-6 grid grid-cols-2 gap-1.5" aria-hidden>
        <span className="h-[3px] rounded-full bg-[#8F6A2A]" />
        <span className={`h-[3px] rounded-full transition-colors duration-300 ${step === 2 ? 'bg-[#8F6A2A]' : 'bg-[rgba(31,26,18,0.12)]'}`} />
      </div>
      <FormError message={formError} />

      {step === 1 ? (
        <form key="s1" onSubmit={toStep2} noValidate className="nl-fade-in">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field id="adv-name" label={t.fields.fullNameRoll} error={s1.errors.name} className="sm:col-span-2">
              <TextInput id="adv-name" autoComplete="name" value={s1.values.name}
                onChange={(e) => s1.set('name', e.target.value)} onBlur={() => s1.blur('name')} error={s1.errors.name} />
            </Field>
            <Field id="adv-phone" label={t.fields.mobile} error={s1.errors.phone}>
              <PhoneInput id="adv-phone" value={s1.values.phone} onValue={(v) => s1.set('phone', v)}
                onBlur={() => s1.blur('phone')} error={s1.errors.phone} />
            </Field>
            <Field id="adv-email" label={t.fields.email} error={s1.errors.email}>
              <TextInput id="adv-email" type="email" autoComplete="email" placeholder={t.fields.emailPlaceholder}
                value={s1.values.email} onChange={(e) => s1.set('email', e.target.value)}
                onBlur={() => s1.blur('email')} error={s1.errors.email} />
            </Field>
            <Field id="adv-barCouncil" label={t.fields.barCouncil} error={s1.errors.barCouncil} className="sm:col-span-2">
              <SelectInput id="adv-barCouncil" value={s1.values.barCouncil}
                onChange={(e) => s1.set('barCouncil', e.target.value)} onBlur={() => s1.blur('barCouncil')} error={s1.errors.barCouncil}>
                <option value="">{t.fields.barCouncilPlaceholder}</option>
                {BAR_COUNCILS.map((b) => (
                  <option key={b.code} value={b.code}>{tr(b.name)}</option>
                ))}
              </SelectInput>
            </Field>
            <Field id="adv-enrollmentNumber" label={t.fields.enrollment} error={s1.errors.enrollmentNumber}>
              <TextInput id="adv-enrollmentNumber" autoCapitalize="characters" placeholder={t.fields.enrollmentPlaceholder}
                value={s1.values.enrollmentNumber} onChange={(e) => s1.set('enrollmentNumber', e.target.value)}
                onBlur={() => s1.blur('enrollmentNumber')} error={s1.errors.enrollmentNumber} />
            </Field>
            <Field id="adv-enrollmentYear" label={t.fields.year} error={s1.errors.enrollmentYear}>
              <TextInput id="adv-enrollmentYear" inputMode="numeric" maxLength={4} placeholder={String(CURRENT_YEAR - 5)}
                value={s1.values.enrollmentYear}
                onChange={(e) => s1.set('enrollmentYear', e.target.value.replace(/\D/g, '').slice(0, 4))}
                onBlur={() => s1.blur('enrollmentYear')} error={s1.errors.enrollmentYear} />
            </Field>
          </div>
          <p className="mt-5 border-l-2 border-[#8F6A2A]/50 pl-3 text-[13px] leading-relaxed text-[#6A6154]">{t.signup.helper}</p>
          <PrimaryButton className="mt-6">{t.signup.continue}</PrimaryButton>
        </form>
      ) : (
        <form key="s2" onSubmit={create} noValidate className="nl-fade-in space-y-6">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field id="adv-city" label={t.fields.city} error={s2.errors.city}>
              <TextInput id="adv-city" autoComplete="address-level2" placeholder={t.fields.cityPlaceholder}
                value={s2.values.city} onChange={(e) => s2.set('city', e.target.value)}
                onBlur={() => s2.blur('city')} error={s2.errors.city} />
            </Field>
            <Field id="adv-fee" label={t.fields.fee} error={s2.errors.fee} hint={t.fields.feeHint}>
              <TextInput id="adv-fee" inputMode="numeric" placeholder="1500" hasHint
                value={s2.values.fee} onChange={(e) => s2.set('fee', e.target.value.replace(/\D/g, '').slice(0, 5))}
                onBlur={() => s2.blur('fee')} error={s2.errors.fee} />
            </Field>
          </div>
          <div data-field="adv-practiceAreas">
            <ChipGroup name="adv-practiceAreas" label={t.fields.practiceAreas} error={s2.errors.practiceAreas}
              options={PRACTICE_AREAS.map((p) => ({ id: p.id, label: tr(p.label) }))}
              value={s2.values.practiceAreas} onChange={(v) => { s2.set('practiceAreas', v); s2.blur('practiceAreas'); }} />
          </div>
          <div data-field="adv-languages">
            <ChipGroup name="adv-languages" label={t.fields.languages} error={s2.errors.languages}
              options={LANGUAGE_OPTIONS.map((l) => ({ id: l.code, label: l.label, dir: l.dir, lang: l.code }))}
              value={s2.values.languages} onChange={(v) => { s2.set('languages', v); s2.blur('languages'); }} />
          </div>
          <fieldset data-field="adv-modes" aria-describedby={s2.errors.modes ? 'adv-modes-error' : undefined}>
            <legend className="mb-2 text-[13px] text-[#6A6154]">{t.fields.modes}</legend>
            <div className="flex flex-wrap gap-x-6 gap-y-3">
              {CONSULTATION_MODES.map((m) => (
                <Checkbox key={m.id} id={`adv-mode-${m.id}`} checked={s2.values.modes.includes(m.id)}
                  onChange={(on) => {
                    s2.set('modes', on ? [...s2.values.modes, m.id] : s2.values.modes.filter((x) => x !== m.id));
                    s2.blur('modes');
                  }}>
                  <span className="text-[#1F1A12]">{tr(m.label)}</span>
                </Checkbox>
              ))}
            </div>
            {s2.errors.modes && <p id="adv-modes-error" className="mt-1.5 text-[13px] text-[#B4452B]">{s2.errors.modes}</p>}
          </fieldset>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field id="adv-password" label={t.fields.password} error={s2.errors.password}>
              <PasswordInput id="adv-password" autoComplete="new-password" value={s2.values.password} hasHint
                onChange={(e) => s2.set('password', e.target.value)} onBlur={() => s2.blur('password')}
                error={s2.errors.password} />
            </Field>
            <Field id="adv-confirmPassword" label={t.fields.confirmPassword} error={s2.errors.confirmPassword}>
              <PasswordInput id="adv-confirmPassword" autoComplete="new-password" value={s2.values.confirmPassword}
                onChange={(e) => s2.set('confirmPassword', e.target.value)} onBlur={() => s2.blur('confirmPassword')}
                error={s2.errors.confirmPassword} />
            </Field>
          </div>
          <div className="-mt-3">
            <StrengthHints password={s2.values.password} id="adv-password-hint" />
          </div>
          <Checkbox id="adv-declaration" checked={s2.values.declaration}
            onChange={(v) => { s2.set('declaration', v); }} onBlur={() => s2.blur('declaration')} error={s2.errors.declaration}>
            {t.signup.declaration}
          </Checkbox>
          <Checkbox id="adv-terms" checked={s2.values.terms}
            onChange={(v) => { s2.set('terms', v); }} onBlur={() => s2.blur('terms')} error={s2.errors.terms}>
            {t.signup.agreePrefix}{' '}
            <a href="/terms" target="_blank" rel="noopener noreferrer" className={linkCls}>{t.signup.terms}</a>{' '}
            {t.signup.and}{' '}
            <a href="/privacy" target="_blank" rel="noopener noreferrer" className={linkCls}>{t.signup.privacy}</a>
          </Checkbox>
          <div className="flex items-center gap-4">
            <TextButton onClick={() => { setFormError(null); setStep(1); }} disabled={loading} className="shrink-0 px-2 py-3">
              {t.signup.back}
            </TextButton>
            <PrimaryButton loading={loading} loadingText={t.signup.checking}>
              {t.signup.create}
            </PrimaryButton>
          </div>
        </form>
      )}
    </div>
  );
}
