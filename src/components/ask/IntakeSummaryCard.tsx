'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { IntakeAssessment } from '@/lib/ai/prompts';
import { AskI18nStrings } from '@/lib/i18n/ask';
import { LanguageInfo } from '@/lib/languages';
import { useT } from '@/lib/i18n/locale';
import { N } from '@/lib/i18n/translate';
import { buttonClass } from '@/components/primitives/styles';

interface IntakeSummaryCardProps {
  intake: IntakeAssessment;
  language: LanguageInfo;
  i18n: AskI18nStrings;
  consultationId?: string;
}

const CATEGORY_NAMES: Record<IntakeAssessment['category'], string> = {
  property: N('Property & Real Estate Dispute'),
  family: N('Family & Matrimonial Matter'),
  criminal: N('Criminal Law & Defense'),
  consumer: N('Consumer Protection Dispute'),
  labour: N('Labour & Employment Matter'),
  cyber: N('Cybercrime & Information Technology'),
  business: N('Commercial & Business Contract'),
  tenancy: N('Tenancy, Lease & Rent Matter'),
  documents: N('Documentation, Stamp Duty & Registration'),
  other: N('General Legal Assessment'),
};

const RECOMMENDED_HELP_LABELS: Record<IntakeAssessment['recommended_help'], string> = {
  lawyer: N('Consult a Specialized Advocate'),
  legal_aid: N('Free Legal Aid (DLSA / NALSA Helpline 15100)'),
  police: N('Lodge Police FIR / Cyber Police Complaint'),
  govt_department: N('Approach Consumer Forum or Concerned Authority'),
  information_only: N('Informational Understanding / Pre-Litigation Review'),
};

export function IntakeSummaryCard({ intake, language, i18n, consultationId }: IntakeSummaryCardProps) {
  const t = useT();
  // Checkbox state for interactive document checklist
  const [checkedDocs, setCheckedDocs] = useState<Record<number, boolean>>({});

  const toggleDoc = (index: number) => {
    setCheckedDocs((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  // Urgency styling and label
  const urgencyConfig = {
    low: {
      label: i18n.urgencyLow,
      cls: 'border-success/40 bg-success/10 text-success',
    },
    medium: {
      label: i18n.urgencyMedium,
      cls: 'border-bronze/40 bg-bronze/10 text-bronze-deep',
    },
    high: {
      label: i18n.urgencyHigh,
      cls: 'border-warning/50 bg-warning/10 text-warning',
    },
    emergency: {
      label: i18n.urgencyEmergency,
      cls: 'border-danger/50 bg-danger/10 text-danger-deep',
    },
  };

  const urgencyBadge = urgencyConfig[intake.urgency] || urgencyConfig.medium;
  const categoryDisplayName = CATEGORY_NAMES[intake.category] || intake.category;
  const recommendedHelpLabel = RECOMMENDED_HELP_LABELS[intake.recommended_help] || intake.recommended_help;

  return (
    <div className="mt-6 w-full rounded-panel border border-line bg-raised p-6 text-left shadow-paper md:p-8">
      {/* Top Header with Category Badge and Urgency */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-5">
        <div>
          <span className="mb-1 block text-caption text-bronze-deep">
            {i18n.intakeSummaryTitle}
          </span>
          <h3 className="font-display text-h3 font-medium text-ink">
            {t(categoryDisplayName)}
          </h3>
          {intake.lawyer_specialisation && (
            <span className="mt-1 block text-caption text-muted">
              {t('Field')}: {intake.lawyer_specialisation}
            </span>
          )}
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-caption text-muted">{i18n.urgencyLabel}:</span>
          <span
            className={`rounded-full border px-3 py-1 text-caption font-medium ${urgencyBadge.cls}`}
          >
            {urgencyBadge.label}
          </span>
        </div>
      </div>

      {/* Summary Section */}
      <div className="py-5 border-b border-line-soft">
        <p className="text-body text-ink-soft">
          {intake.summary_en}
        </p>
      </div>

      {/* Facts Missing / Questions to Clarify */}
      {intake.facts_missing && intake.facts_missing.length > 0 && (
        <div className="py-5 border-b border-line-soft">
          <h4 className="mb-3 text-caption font-medium text-bronze-deep">
            {t('Key Information to Clarify for Legal Counsel')}
          </h4>
          <ul className="space-y-2">
            {intake.facts_missing.map((q, idx) => (
              <li key={idx} className="flex items-start gap-2 text-small text-muted">
                <span aria-hidden className="font-display text-bronze-deep">?</span>
                <span className="leading-snug">{q}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Interactive Document Checklist */}
      {intake.documents_needed && intake.documents_needed.length > 0 && (
        <div className="py-5 border-b border-line-soft">
          <h4 className="mb-3 text-caption font-medium text-bronze-deep">
            {i18n.documentsNeededTitle}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {intake.documents_needed.map((doc, idx) => {
              const isChecked = !!checkedDocs[idx];
              return (
                <label
                  key={idx}
                  onClick={() => toggleDoc(idx)}
                  className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-control border p-3 transition-colors duration-base ${
                    isChecked
                      ? 'border-bronze/50 bg-bronze/10 text-ink'
                      : 'border-line bg-paper text-ink-soft hover:border-bronze'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleDoc(idx)}
                    className="mt-0.5 h-5 w-5 shrink-0 accent-bronze"
                  />
                  <span className={`text-small ${isChecked ? 'text-muted line-through' : ''}`}>
                    {doc}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Recommended Next Step & Lawyer Matching CTA */}
      <div className="pt-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="max-w-xl">
          <span className="mb-1 block text-caption font-medium text-bronze-deep">
            {i18n.recommendedActionTitle}
          </span>
          <p className="text-small font-medium text-ink">
            {t(recommendedHelpLabel)}
          </p>
        </div>

        {/* Find a matching advocate button */}
        <Link
          href={`/discover?${new URLSearchParams({ category: intake.category, lang: intake.language, ...(intake.city ? { city: intake.city } : {}), rank: 'true' })}`}
          onClick={() => {
            try {
              sessionStorage.setItem('nyaylink:intake', JSON.stringify(intake));
              if (consultationId) sessionStorage.setItem('nyaylink:consultation', consultationId);
            } catch { /* The directory can still use the query parameters. */ }
          }}
          className={buttonClass({ variant: 'primary', size: 'lg', className: 'whitespace-normal text-center' })}
        >
          <span>{i18n.findLawyerButton}</span>
          <span aria-hidden>→</span>
        </Link>
      </div>
    </div>
  );
}
