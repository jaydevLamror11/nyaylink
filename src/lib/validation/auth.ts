import { z } from 'zod';
import { t } from '@/lib/i18n/auth';

const E = t.errors;
export const CURRENT_YEAR = new Date().getFullYear();

export const mobileSchema = z.string().trim().regex(/^[6-9]\d{9}$/, { message: E.mobile });
export const emailSchema = z.string().trim().min(1, { message: E.email }).email({ message: E.email });
export const passwordSchema = z
  .string()
  .min(8, { message: E.password })
  .regex(/[A-Za-z]/, { message: E.password })
  .regex(/\d/, { message: E.password });
export const enrollmentSchema = z
  .string()
  .trim()
  .min(4, { message: E.enrollment })
  .max(30, { message: E.enrollment })
  .regex(/^[A-Za-z0-9/-]+$/, { message: E.enrollment });
const nameSchema = z.string().trim().min(2, { message: E.name }).max(80, { message: E.name });
const accepted = (msg: string) => z.boolean().refine((v) => v === true, { message: msg });

export const phoneLoginSchema = z.object({ phone: mobileSchema });

export const advocateLoginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, { message: E.passwordRequired }),
});

export const clientSignupSchema = z.object({
  name: nameSchema,
  phone: mobileSchema,
  language: z.string().min(1, { message: E.required }),
  terms: accepted(E.terms),
});

export const advocateStep1Schema = z.object({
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

export const advocateStep2Schema = z
  .object({
    city: z.string().trim().min(2, { message: E.city }),
    practiceAreas: z.array(z.string()).min(1, { message: E.practiceAreas }),
    languages: z.array(z.string()).min(1, { message: E.languages }),
    fee: z
      .string()
      .trim()
      .regex(/^\d+$/, { message: E.fee })
      .refine((v) => Number(v) >= 0 && Number(v) <= 50000, { message: E.fee }),
    modes: z.array(z.string()).min(1, { message: E.modes }),
    password: passwordSchema,
    confirmPassword: z.string(),
    declaration: accepted(E.declaration),
  })
  .refine((d) => d.password === d.confirmPassword, { message: E.confirm, path: ['confirmPassword'] });

export type ClientSignupValues = z.infer<typeof clientSignupSchema>;
export type AdvocateStep1Values = z.infer<typeof advocateStep1Schema>;
export type AdvocateStep2Values = z.infer<typeof advocateStep2Schema>;

export function passwordChecks(pw: string) {
  return [
    { label: t.strength.length, ok: pw.length >= 8 },
    { label: t.strength.letter, ok: /[A-Za-z]/.test(pw) },
    { label: t.strength.number, ok: /\d/.test(pw) },
  ];
}
