'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { IntakeAssessment } from '@/lib/ai/prompts';
import { AskI18nStrings } from '@/lib/i18n/ask';
import { LanguageInfo } from '@/lib/languages';
import { useT } from '@/lib/i18n/locale';
import { N } from '@/lib/i18n/translate';

interface IntakeSummaryCardProps {
  intake: IntakeAssessment;
  language: LanguageInfo;
  i18n: AskI18nStrings;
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

export function IntakeSummaryCard({ intake, language, i18n }: IntakeSummaryCardProps) {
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
      bg: 'bg-emerald-50',
      border: 'border-emerald-700/30',
      text: 'text-emerald-800',
    },
    medium: {
      label: i18n.urgencyMedium,
      bg: 'bg-amber-50',
      border: 'border-amber-600/30',
      text: 'text-amber-800',
    },
    high: {
      label: i18n.urgencyHigh,
      bg: 'bg-orange-950/40',
      border: 'border-orange-600/30',
      text: 'text-orange-300',
    },
    emergency: {
      label: i18n.urgencyEmergency,
      bg: 'bg-rose-50',
      border: 'border-rose-700/30',
      text: 'text-rose-800 animate-pulse',
    },
  };

  const urgencyBadge = urgencyConfig[intake.urgency] || urgencyConfig.medium;
  const categoryDisplayName = CATEGORY_NAMES[intake.category] || intake.category;
  const recommendedHelpLabel = RECOMMENDED_HELP_LABELS[intake.recommended_help] || intake.recommended_help;

  return (
    <div className="w-full mt-6 bg-[#EFE8DA] border border-[rgba(143,106,42,0.25)] rounded-lg p-6 md:p-8 text-left shadow-[0_4px_30px_rgba(60,40,10,0.22)]">
      {/* Top Header with Category Badge and Urgency */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(143,106,42,0.15)] pb-5">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-[#8F6A2A] block mb-1">
            {i18n.intakeSummaryTitle}
          </span>
          <h3 className="font-serif text-2xl font-medium text-[#1F1A12]">
            {t(categoryDisplayName)}
          </h3>
          {intake.lawyer_specialisation && (
            <span className="text-xs text-[#6A6154] font-mono block mt-1">
              {t('Field')}: {intake.lawyer_specialisation}
            </span>
          )}
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-xs text-[#6A6154] font-medium">{i18n.urgencyLabel}:</span>
          <span
            className={`px-3 py-1 text-xs font-semibold uppercase tracking-wider rounded-full border ${urgencyBadge.bg} ${urgencyBadge.border} ${urgencyBadge.text}`}
          >
            {urgencyBadge.label}
          </span>
        </div>
      </div>

      {/* Summary Section */}
      <div className="py-5 border-b border-[rgba(143,106,42,0.12)]">
        <p className="text-[15px] leading-relaxed text-[#1F1A12]/95">
          {intake.summary_en}
        </p>
      </div>

      {/* Facts Missing / Questions to Clarify */}
      {intake.facts_missing && intake.facts_missing.length > 0 && (
        <div className="py-5 border-b border-[rgba(143,106,42,0.12)]">
          <h4 className="text-xs font-mono uppercase tracking-wider text-[#8F6A2A] mb-3">
            {t('Key Information to Clarify for Legal Counsel')}
          </h4>
          <ul className="space-y-2">
            {intake.facts_missing.map((q, idx) => (
              <li key={idx} className="text-sm text-[#6A6154] flex items-start space-x-2">
                <span className="text-[#8F6A2A] font-serif mr-1">?</span>
                <span className="leading-snug">{q}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Interactive Document Checklist */}
      {intake.documents_needed && intake.documents_needed.length > 0 && (
        <div className="py-5 border-b border-[rgba(143,106,42,0.12)]">
          <h4 className="text-xs font-mono uppercase tracking-wider text-[#8F6A2A] mb-3">
            {i18n.documentsNeededTitle}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {intake.documents_needed.map((doc, idx) => {
              const isChecked = !!checkedDocs[idx];
              return (
                <label
                  key={idx}
                  onClick={() => toggleDoc(idx)}
                  className={`flex items-start space-x-3 p-2.5 rounded border cursor-pointer transition-colors ${
                    isChecked
                      ? 'bg-[#8F6A2A]/10 border-[#8F6A2A]/40 text-[#1F1A12]'
                      : 'bg-[#FAF6EE]/40 border-[rgba(143,106,42,0.15)] text-[#6A6154] hover:border-[#8F6A2A]/30'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleDoc(idx)}
                    className="mt-0.5 rounded border-[#8F6A2A]/40 text-[#8F6A2A] focus:ring-[#8F6A2A] bg-transparent"
                  />
                  <span className={`text-xs leading-snug ${isChecked ? 'line-through text-[#6A6154]' : ''}`}>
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
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#8F6A2A] block mb-1">
            {i18n.recommendedActionTitle}
          </span>
          <p className="text-sm text-[#1F1A12] font-medium leading-relaxed">
            {t(recommendedHelpLabel)}
          </p>
        </div>

        {/* Find a matching advocate button */}
        <Link
          href={`/discover?category=${encodeURIComponent(categoryDisplayName)}&lang=${language.shortCode}`}
          className="whitespace-nowrap px-6 py-3 rounded-full text-xs font-semibold uppercase tracking-wider bg-[#8F6A2A] text-[#FFFDF8] hover:bg-[#8F6A2A] transition-all text-center focus:outline-none focus:ring-2 focus:ring-[#8F6A2A] shadow-[0_0_20px_rgba(143,106,42,0.25)] flex items-center justify-center space-x-2"
        >
          <span>{i18n.findLawyerButton}</span>
          <span>→</span>
        </Link>
      </div>
    </div>
  );
}
