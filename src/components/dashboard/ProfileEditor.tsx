'use client';

import { useState, type FormEvent } from 'react';
import { api, type AdvocateProfile, type AdvocateProfilePatch } from '@/lib/api';
import { BAR_COUNCILS, practiceStates } from '@/lib/constants/bar-councils';
import { CONSULTATION_MODES, PRACTICE_AREAS } from '@/lib/constants/practice-areas';
import { LANGUAGE_OPTIONS } from '@/lib/language-options';
import { useT } from '@/lib/i18n/locale';
import { ChipGroup, Checkbox, Field, SelectInput, TextInput } from '@/components/auth/controls';
import { toast } from '@/components/auth/toast';
import { Button } from '@/components/primitives/Button';
import { Modal } from '@/components/primitives/Modal';
import { Notice } from '@/components/primitives/Notice';
import { fieldBase } from '@/components/primitives/styles';
import { useErrorText } from '@/lib/i18n/use-error-text';

const same = (a: string[], b: string[]) => a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|');

/** Edit the factual listing fields. Changing the enrollment details sends the profile back to verification. */
export function ProfileEditor({ profile, onClose, onSaved }: { profile: AdvocateProfile; onClose: () => void; onSaved: (p: AdvocateProfile) => void }) {
  const t = useT();
  const errorText = useErrorText();
  const [v, setV] = useState({
    name: profile.name,
    city: profile.city,
    state: profile.state ?? '',
    courts: (profile.courts ?? []).join(', '),
    practiceAreas: profile.practiceAreas,
    languages: profile.languages,
    fee: String(profile.feeInr),
    feeNotes: profile.feeNotes ?? '',
    modes: profile.modes,
    education: profile.education ?? '',
    bio: profile.bio ?? '',
    enrollmentNumber: profile.enrollmentNumber,
    barCouncil: profile.barCouncil,
    enrollmentYear: String(profile.enrollmentYear),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const set = <K extends keyof typeof v>(k: K, value: (typeof v)[K]) => {
    setV((cur) => ({ ...cur, [k]: value }));
    setConfirming(false);
  };

  const identityChanged =
    v.enrollmentNumber.trim().toUpperCase() !== profile.enrollmentNumber.toUpperCase() ||
    v.barCouncil !== profile.barCouncil ||
    Number(v.enrollmentYear) !== profile.enrollmentYear;

  const states = practiceStates(v.barCouncil);
  const stateOptions = v.state && !states.includes(v.state) ? [...states, v.state] : states;

  const validate = () => {
    const e: Record<string, string> = {};
    if (v.name.trim().length < 2) e.name = t('Enter your name.');
    if (v.city.trim().length < 2) e.city = t('Enter your city.');
    if (!v.practiceAreas.length) e.practiceAreas = t('Choose at least one practice area.');
    if (!v.languages.length) e.languages = t('Choose at least one language.');
    if (!v.modes.length) e.modes = t('Choose at least one consultation mode.');
    if (v.fee === '' || Number(v.fee) > 50000) e.fee = t('Enter a fee between ₹0 and ₹50,000.');
    if (!/^[A-Za-z0-9/-]{4,30}$/.test(v.enrollmentNumber.trim())) e.enrollmentNumber = t('Enter your enrollment number as on your Bar Council certificate.');
    const y = Number(v.enrollmentYear);
    if (!(y >= 1950 && y <= new Date().getFullYear())) e.enrollmentYear = t('Enter a valid year.');
    return e;
  };

  const patch = (): AdvocateProfilePatch => {
    const p: AdvocateProfilePatch = {};
    const courts = v.courts.split(',').map((c) => c.trim()).filter(Boolean);
    if (v.name.trim() !== profile.name) p.name = v.name.trim();
    if (v.city.trim() !== profile.city) p.city = v.city.trim();
    if (v.state && v.state !== profile.state) p.state = v.state;
    if (!same(courts, profile.courts ?? [])) p.courts = courts;
    if (!same(v.practiceAreas, profile.practiceAreas)) p.practiceAreas = v.practiceAreas;
    if (!same(v.languages, profile.languages)) p.languages = v.languages;
    if (Number(v.fee) !== profile.feeInr) p.feeInr = Number(v.fee);
    if (v.feeNotes.trim() !== (profile.feeNotes ?? '')) p.feeNotes = v.feeNotes.trim();
    if (!same(v.modes, profile.modes)) p.modes = v.modes;
    if (v.education.trim() !== (profile.education ?? '')) p.education = v.education.trim();
    if (v.bio.trim() !== (profile.bio ?? '')) p.bio = v.bio.trim();
    if (identityChanged) {
      p.enrollmentNumber = v.enrollmentNumber.trim().toUpperCase();
      p.barCouncil = v.barCouncil;
      p.enrollmentYear = Number(v.enrollmentYear);
    }
    return p;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (saving) return;
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;
    if (identityChanged && !confirming) {
      setConfirming(true);
      return;
    }
    const body = patch();
    if (!Object.keys(body).length) return onClose();
    setSaving(true);
    setProblem(null);
    try {
      const saved = await api.updateProfile(body);
      toast(identityChanged ? t('Saved. Your profile is pending verification again.') : t('Profile saved.'));
      onSaved(saved);
      onClose();
    } catch (err) {
      setProblem(errorText(err, t('Your profile could not be saved. Please try again.')));
      setConfirming(false);
      setSaving(false);
    }
  };

  return (
    <Modal title={t('Edit your listing')} onClose={onClose} widthClass="sm:max-w-[640px]">
      <form onSubmit={submit} noValidate className="space-y-5">
        {problem && <Notice tone="danger">{problem}</Notice>}

        <Field id="pe-name" label={t('Name on roll')} error={errors.name}>
          <TextInput id="pe-name" value={v.name} maxLength={80} onChange={(e) => set('name', e.target.value)} error={errors.name} />
        </Field>

        <fieldset className="space-y-4 rounded-control border border-line p-4">
          <legend className="px-1 text-caption text-muted">{t('Enrollment details')}</legend>
          <Field id="pe-council" label={t('Bar Council')}>
            <SelectInput id="pe-council" value={v.barCouncil} onChange={(e) => set('barCouncil', e.target.value)}>
              {BAR_COUNCILS.map((b) => <option key={b.code} value={b.code}>{t(b.name)}</option>)}
            </SelectInput>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="pe-enr" label={t('Enrollment no.')} error={errors.enrollmentNumber}>
              <TextInput id="pe-enr" value={v.enrollmentNumber} onChange={(e) => set('enrollmentNumber', e.target.value)} error={errors.enrollmentNumber} />
            </Field>
            <Field id="pe-year" label={t('Enrollment year')} error={errors.enrollmentYear}>
              <TextInput id="pe-year" inputMode="numeric" maxLength={4} value={v.enrollmentYear} onChange={(e) => set('enrollmentYear', e.target.value.replace(/\D/g, ''))} error={errors.enrollmentYear} />
            </Field>
          </div>
          {identityChanged && (
            <Notice tone="warning">
              {t('Changing your enrollment number, Bar Council or enrollment year sends your profile back to pending verification. You will not appear in the directory until it is checked again.')}
            </Notice>
          )}
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="pe-city" label={t('City')} error={errors.city}>
            <TextInput id="pe-city" value={v.city} onChange={(e) => set('city', e.target.value)} error={errors.city} />
          </Field>
          <Field id="pe-state" label={t('State of practice')}>
            <SelectInput id="pe-state" value={v.state} onChange={(e) => set('state', e.target.value)}>
              {!v.state && <option value="">—</option>}
              {stateOptions.map((s) => <option key={s} value={s}>{s}</option>)}
            </SelectInput>
          </Field>
        </div>

        <Field id="pe-courts" label={t('Courts')} hint={t('Separate courts with commas.')}>
          <TextInput id="pe-courts" hasHint value={v.courts} onChange={(e) => set('courts', e.target.value)} />
        </Field>

        <ChipGroup name="pe-areas" label={t('Practice areas')} error={errors.practiceAreas}
          options={PRACTICE_AREAS.map((p) => ({ id: p.id, label: t(p.label) }))}
          value={v.practiceAreas} onChange={(x) => set('practiceAreas', x)} />
        <ChipGroup name="pe-langs" label={t('Languages')} error={errors.languages}
          options={LANGUAGE_OPTIONS.map((l) => ({ id: l.code, label: l.label, dir: l.dir, lang: l.code }))}
          value={v.languages} onChange={(x) => set('languages', x)} />

        <fieldset>
          <legend className="mb-2 text-caption text-muted">{t('Consultation modes')}</legend>
          <div className="flex flex-wrap gap-x-6 gap-y-3">
            {CONSULTATION_MODES.map((m) => (
              <Checkbox key={m.id} id={`pe-mode-${m.id}`} checked={v.modes.includes(m.id)}
                onChange={(on) => set('modes', on ? [...v.modes, m.id] : v.modes.filter((x) => x !== m.id))}>
                <span className="text-ink">{t(m.label)}</span>
              </Checkbox>
            ))}
          </div>
          {errors.modes && <p className="mt-1.5 text-caption text-danger-deep">{errors.modes}</p>}
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="pe-fee" label={t('Indicative fee (₹)')} error={errors.fee}>
            <TextInput id="pe-fee" inputMode="numeric" value={v.fee} onChange={(e) => set('fee', e.target.value.replace(/\D/g, '').slice(0, 5))} error={errors.fee} />
          </Field>
          <Field id="pe-feenotes" label={t('Fee notes')}>
            <TextInput id="pe-feenotes" maxLength={300} value={v.feeNotes} onChange={(e) => set('feeNotes', e.target.value)} />
          </Field>
        </div>

        <Field id="pe-edu" label={t('Education')}>
          <TextInput id="pe-edu" maxLength={500} value={v.education} onChange={(e) => set('education', e.target.value)} />
        </Field>
        <Field id="pe-bio" label={t('About')} hint={t('Facts only. Listings cannot advertise.')}>
          <textarea id="pe-bio" rows={4} maxLength={1500} className={`${fieldBase} py-3`} value={v.bio} onChange={(e) => set('bio', e.target.value)} />
        </Field>

        {confirming && (
          <Notice tone="warning" role="alert" title={t('Send this profile back to pending verification?')}>
            {t('You will be hidden from the directory until your enrollment details are checked again.')}
          </Notice>
        )}
        <div className="flex flex-wrap justify-end gap-3">
          <Button type="button" variant="quiet" size="md" onClick={onClose}>{t('Cancel')}</Button>
          <Button type="submit" size="md" disabled={saving}>
            {confirming ? t('Save and go back to pending') : t('Save changes')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
