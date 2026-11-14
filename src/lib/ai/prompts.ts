import { z } from 'zod';

export const INTAKE_DELIMITER = '<<<INTAKE>>>';

export const IntakeSchema = z.object({
  category: z.enum([
    'property',
    'family',
    'criminal',
    'consumer',
    'labour',
    'cyber',
    'business',
    'tenancy',
    'documents',
    'other',
  ]),
  urgency: z.enum(['low', 'medium', 'high', 'emergency']),
  summary_en: z.string().min(1).max(4000),
  facts_missing: z.array(z.string()).default([]),
  documents_needed: z.array(z.string()).default([]),
  recommended_help: z.enum([
    'lawyer',
    'legal_aid',
    'police',
    'govt_department',
    'information_only',
  ]),
  lawyer_specialisation: z.string().nullable().default(null),
  language: z.string(),
  city: z.string().nullable().default(null),
});

export type IntakeAssessment = z.infer<typeof IntakeSchema>;
