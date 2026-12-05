import { z } from 'zod';
import { authStrings, useAuthT, type AuthStrings } from '@/lib/i18n/auth';
import type { Locale } from '@/lib/i18n/translate';

export const CURRENT_YEAR = new Date().getFullYear();

function build(t: AuthStrings) {
  const E = t.errors;
  const mobileSchema = z.string().trim().regex(/^[6-9]\d{9}$/, { message: E.mobile });
  const emailSchema = z.string().trim().min(1, { message: E.email }).email({ message: E.email });
  const passwordSchema = z
    .string()
    .min(8, { message: E.password })
    .regex(/[A-Za-z]/, { message: E.password })
    .regex(/\d/, { message: E.password });
  const enrollmentSchema = z
    .string()
    .trim()
    .min(4, { message: E.enrollment })
    .max(30, { message: E.enrollment })
    .regex(/^[A-Za-z0-9/-]+$/, { message: E.enrollment });
  const nameSchema = z.string().trim().min(2, { message: E.name }).max(80, { message: E.name });
  const accepted = (msg: string) => z.boolean().refine((v) => v === true, { message: msg });

  const phoneLoginSchema = z.object({ phone: mobileSchema });

  const advocateLoginSchema = z.object({
    email: emailSchema,
    password: z.string().min(1, { message: E.passwordRequired }),
  });

  const clientSignupSchema = z.object({
    name: nameSchema,
    phone: mobileSchema,
    language: z.string().min(1, { message: E.required }),
    terms: accepted(E.terms),
  });

  const googleClientSignupSchema = z.object({
    name: nameSchema,
    language: z.string().min(1, { message: E.required }),
    terms: accepted(E.terms),
  });

  const advocateStep1Schema = z.object({
    name: nameSchema,
    phone: mobileSchema,
    barCouncil: z.string().min(1, { message: E.barCouncil }),
    enrollmentNumber: enrollmentSchema,
    enrollmentYear: z
      .string()
      .trim()
      .regex(/^\d{4}$/, { message: E.year(CURRENT_YEAR) })
      .refine((v) => Number(v) >= 1961 && Number(v) <= CURRENT_YEAR, { message: E.year(CURRENT_YEAR) }),
    email: emailSchema,
  });

  const advocateGoogleStep1Schema = z.object({
    name: nameSchema,
    barCouncil: z.string().min(1, { message: E.barCouncil }),
    enrollmentNumber: enrollmentSchema,
    enrollmentYear: z
      .string()
      .trim()
      .regex(/^\d{4}$/, { message: E.year(CURRENT_YEAR) })
      .refine((v) => Number(v) >= 1961 && Number(v) <= CURRENT_YEAR, { message: E.year(CURRENT_YEAR) }),
  });

  const advocateStep2Base = z.object({
    city: z.string().trim().min(2, { message: E.city }),
    state: z.string().min(1, { message: E.state }),
    practiceAreas: z.array(z.string()).min(1, { message: E.practiceAreas }),
    languages: z.array(z.string()).min(1, { message: E.languages }),
    fee: z
      .string()
      .trim()
      .regex(/^\d+$/, { message: E.fee })
      .refine((v) => Number(v) >= 0 && Number(v) <= 50000, { message: E.fee }),
    modes: z.array(z.string()).min(1, { message: E.modes }),
    declaration: accepted(E.declaration),
    terms: accepted(E.terms),
  });

  const advocateStep2Schema = advocateStep2Base
    .extend({
      password: passwordSchema,
      confirmPassword: z.string(),
    })
    .refine((d) => d.password === d.confirmPassword, { message: E.confirm, path: ['confirmPassword'] });

  const advocateGoogleStep2Schema = advocateStep2Base;

  return {
    phoneLoginSchema,
    advocateLoginSchema,
    clientSignupSchema,
    googleClientSignupSchema,
    advocateStep1Schema,
    advocateGoogleStep1Schema,
    advocateStep2Schema,
    advocateGoogleStep2Schema,
  };
}

const cache = new Map<Locale, ReturnType<typeof build>>();

/** Schemas whose error messages are in the visitor's language. */
export function useAuthSchemas() {
  const t = useAuthT();
  const locale: Locale = t === authStrings.hi ? 'hi' : 'en';
  let s = cache.get(locale);
  if (!s) {
    s = build(t);
    cache.set(locale, s);
  }
  return s;
}

export type ClientSignupValues = z.infer<ReturnType<typeof build>['clientSignupSchema']>;
export type AdvocateStep1Values = z.infer<ReturnType<typeof build>['advocateStep1Schema']>;
export type AdvocateStep2Values = z.infer<ReturnType<typeof build>['advocateStep2Schema']>;

export function passwordChecks(pw: string, t: AuthStrings) {
  return [
    { label: t.strength.length, ok: pw.length >= 8 },
    { label: t.strength.letter, ok: /[A-Za-z]/.test(pw) },
    { label: t.strength.number, ok: /\d/.test(pw) },
  ];
}
