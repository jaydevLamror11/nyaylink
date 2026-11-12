'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { api, ApiError, type Lawyer } from '@/lib/api';
import { CONSULTATION_MODES } from '@/lib/constants/practice-areas';
import { dayParts, istTime, nextDays } from '@/lib/booking/ist';
import { documentsNeeded, readIntake, saveConfirmed } from '@/lib/booking/intake';
import { useLocale, useT } from '@/lib/i18n/locale';
import { Checkbox, Field, PhoneInput, PrimaryButton, TextInput } from '@/components/auth/controls';
import { Notice } from '@/components/primitives/Notice';
import { Skeleton } from '@/components/primitives/Skeleton';
import { chipClass, panelCls } from '@/components/primitives/styles';

const MOBILE = /^[6-9]\d{9}$/;

interface Errors {
  mode?: string;
  date?: string;
  slot?: string;
  name?: string;
  phone?: string;
  consent?: string;
}

/** Booking panel on the advocate profile: mode, day, 30-minute slot (IST), contact details, consents. */
export function BookingPanel({ lawyer }: { lawyer: Lawyer }) {
  const t = useT();
  const { locale } = useLocale();
  const router = useRouter();
  const days = useRef(nextDays(14)).current;

  const [mode, setMode] = useState(lawyer.modes.length === 1 ? lawyer.modes[0] : '');
  const [date, setDate] = useState('');
  const [slots, setSlots] = useState<string[] | null>(null);
  const [slotsFailed, setSlotsFailed] = useState(false);
  const [slot, setSlot] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [consentContact, setConsentContact] = useState(false);
  const [consentSummary, setConsentSummary] = useState(false);
  const [intake, setIntake] = useState<Record<string, unknown> | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [notice, setNotice] = useState<{ tone: 'danger' | 'warning'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const busy = useRef(false);
  const slotRequest = useRef(0);

  // The optional summary consent exists, and starts ticked, only when the visitor came from an /ask intake.
  useEffect(() => {
    const found = readIntake();
    setIntake(found);
    setConsentSummary(!!found);
  }, []);

  // A signed-in client gets their details filled in.
  useEffect(() => {
    let alive = true;
    api
      .getSession()
      .then((s) => (s?.role === 'client' ? api.getProfile() : null))
      .then((p) => {
        if (alive && p && !('enrollmentNumber' in p)) {
          setName((cur) => cur || p.name);
          setPhone((cur) => cur || p.phone);
        }
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const loadSlots = useCallback(
    (day: string) => {
      const request = ++slotRequest.current;
      setSlots(null);
      setSlotsFailed(false);
      api
        .getSlots(lawyer.id, day)
        .then((list) => request === slotRequest.current && setSlots(list))
        .catch(() => {
          if (request !== slotRequest.current) return;
          setSlots([]);
          setSlotsFailed(true);
        });
    },
    [lawyer.id],
  );

  const pickDate = (day: string) => {
    setDate(day);
    setSlot('');
    setNotice(null);
    setErrors((e) => ({ ...e, date: undefined, slot: undefined }));
    loadSlots(day);
  };

  const validate = (): Errors => {
    const e: Errors = {};
    if (!mode) e.mode = t('Choose how you would like to consult.');
    if (!date) e.date = t('Choose a day.');
    else if (!slot) e.slot = t('Choose a time.');
    if (name.trim().length < 2) e.name = t('Enter your name.');
    if (!MOBILE.test(phone)) e.phone = t('Enter a valid 10-digit Indian mobile number.');
    if (!consentContact) e.consent = t('Please agree to share your contact details to request a consultation.');
    return e;
  };

  const explain = (err: unknown): string => {
    if (!(err instanceof ApiError)) return t('Something went wrong. Please try again.');
    switch (err.code) {
      case 'network_error':
        return t('Could not reach NyayLink. Check your connection and try again.');
      case 'rate_limited':
        return t('Too many requests from this network. Please wait a little and try again.');
      case 'validation_error':
        return t('Some details look wrong. Please check your name and mobile number and try again.');
      case 'mode_not_offered':
        return t('This advocate does not offer that consultation mode.');
      case 'not_found':
        return t('This advocate is no longer available for booking.');
      default:
        return t('Your request could not be sent. Please try again.');
    }
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (busy.current) return;
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) {
      setNotice(null);
      return;
    }
    busy.current = true;
    setSubmitting(true);
    setNotice(null);
    const shareSummary = !!intake && consentSummary;
    try {
      const booking = await api.createBooking({
        lawyerId: lawyer.id,
        slotStart: slot,
        mode,
        citizenName: name.trim(),
        citizenPhone: phone,
        consentContact: true,
        consentShareSummary: shareSummary,
        ...(shareSummary ? { intake: intake! } : {}),
      });
      const { confirmationToken, ...stored } = booking;
      // The checklist stays on this device (sessionStorage); the server never returns it on the confirmation page.
      saveConfirmed({ booking: stored, documents: shareSummary ? documentsNeeded(intake) : [] });
      const link = `/book/confirmed/${encodeURIComponent(booking.id)}`;
      router.push(confirmationToken ? `${link}?t=${encodeURIComponent(confirmationToken)}` : link);
    } catch (err) {
      if (err instanceof ApiError && (err.code === 'slot_taken' || err.code === 'slot_unavailable' || err.code === 'date_out_of_range')) {
        setSlot('');
        loadSlots(date);
        setNotice({ tone: 'warning', text: t('That time was just taken. The available times have been refreshed; please choose another.') });
      } else {
        setNotice({ tone: 'danger', text: explain(err) });
      }
      busy.current = false;
      setSubmitting(false);
    }
  };

  const modeLabel = (m: string) => t(CONSULTATION_MODES.find((c) => c.id === m)?.label ?? m);

  return (
    <section id="book" aria-labelledby="book-h" className={`${panelCls} p-5 sm:p-6`}>
      <h2 id="book-h" className="font-display text-h3 font-medium">
        {t('Request a consultation')}
      </h2>
      <p className="mt-1 text-small text-muted">{t('Each consultation is 30 minutes. Times are in Indian Standard Time (IST).')}</p>

      <form onSubmit={submit} noValidate className="mt-5 space-y-6">
        {notice && (
          <Notice tone={notice.tone} role={notice.tone === 'danger' ? 'alert' : 'status'}>
            {notice.text}
          </Notice>
        )}

        <fieldset>
          <legend className="mb-2 text-caption text-muted">{t('1. How would you like to consult?')}</legend>
          <div className="flex flex-wrap gap-2">
            {lawyer.modes.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => {
                  setMode(m);
                  setErrors((e) => ({ ...e, mode: undefined }));
                }}
                className={chipClass(mode === m)}
              >
                {modeLabel(m)}
              </button>
            ))}
          </div>
          {errors.mode && <p className="mt-1.5 text-caption text-danger-deep">{errors.mode}</p>}
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-caption text-muted">{t('2. Choose a day')}</legend>
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {days.map((d) => {
              const p = dayParts(d, locale);
              const on = d === date;
              return (
                <button
                  key={d}
                  type="button"
                  data-day={d}
                  aria-pressed={on}
                  aria-label={`${p.weekday} ${p.day} ${p.month}`}
                  onClick={() => pickDate(d)}
                  className={`flex h-[68px] w-[58px] shrink-0 flex-col items-center justify-center rounded-control border text-small transition-colors duration-base ${
                    on ? 'border-bronze bg-bronze/10 text-bronze-deep' : 'border-line-strong text-ink hover:border-bronze'
                  }`}
                >
                  <span className="text-caption text-muted">{p.weekday}</span>
                  <span className="font-display text-h3 leading-none">{p.day}</span>
                  <span className="text-caption text-muted">{p.month}</span>
                </button>
              );
            })}
          </div>
          {errors.date && <p className="mt-1.5 text-caption text-danger-deep">{errors.date}</p>}
        </fieldset>

        {date && (
          <fieldset aria-live="polite">
            <legend className="mb-2 text-caption text-muted">{t('3. Choose a time (IST)')}</legend>
            {slots === null ? (
              <div role="status" aria-label={t('Loading times')} className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {[0, 1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-10" />
                ))}
              </div>
            ) : slotsFailed ? (
              <p className="text-small text-danger-deep">
                {t('The available times could not be loaded.')}{' '}
                <button type="button" onClick={() => loadSlots(date)} className="underline underline-offset-4">
                  {t('Try again')}
                </button>
              </p>
            ) : slots.length === 0 ? (
              <p className="rounded-control border border-dashed border-line px-4 py-5 text-center text-small text-muted">{t('No slots this day')}</p>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {slots.map((s) => (
                  <button
                    key={s}
                    type="button"
                    data-slot={s}
                    aria-pressed={slot === s}
                    onClick={() => {
                      setSlot(s);
                      setErrors((e) => ({ ...e, slot: undefined }));
                    }}
                    className={chipClass(slot === s, 'justify-center px-2')}
                  >
                    {istTime(s, locale)}
                  </button>
                ))}
              </div>
            )}
            {errors.slot && <p className="mt-1.5 text-caption text-danger-deep">{errors.slot}</p>}
          </fieldset>
        )}

        <div className="space-y-4">
          <p className="text-caption text-muted">{t('4. Your details')}</p>
          <Field id="book-name" label={t('Your name')} error={errors.name}>
            <TextInput id="book-name" autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} error={errors.name} />
          </Field>
          <Field id="book-phone" label={t('Mobile number')} error={errors.phone}>
            <PhoneInput id="book-phone" value={phone} onValue={setPhone} error={errors.phone} />
          </Field>
        </div>

        <div className="space-y-3">
          <Checkbox
            id="book-consent-contact"
            checked={consentContact}
            onChange={(v) => {
              setConsentContact(v);
              if (v) setErrors((e) => ({ ...e, consent: undefined }));
            }}
            error={errors.consent}
          >
            {t('Share my name and phone number with this advocate so they can arrange the consultation.')}
          </Checkbox>
          {intake && (
            <Checkbox id="book-consent-summary" checked={consentSummary} onChange={setConsentSummary}>
              {t('Also share my case summary from NyayLink AI.')}
            </Checkbox>
          )}
        </div>

        <PrimaryButton loading={submitting} loadingText={t('Sending request')}>
          {t('Request consultation')}
        </PrimaryButton>
        <p className="text-caption text-muted">{t('This sends a request. The advocate confirms the slot and agrees the final fee with you.')}</p>
      </form>
    </section>
  );
}
