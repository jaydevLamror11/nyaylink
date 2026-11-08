'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { IntakeAssessment } from '@/lib/ai/prompts';
import { AskI18nStrings } from '@/lib/i18n/ask';
import { LanguageInfo } from '@/lib/languages';

interface IntakeSummaryCardProps {
  intake: IntakeAssessment;
  language: LanguageInfo;
  i18n: AskI18nStrings;
}

const CATEGORY_NAMES: Record<IntakeAssessment['category'], string> = {
  property: 'Property & Real Estate Dispute',
  family: 'Family & Matrimonial Matter',
  criminal: 'Criminal Law & Defense',
  consumer: 'Consumer Protection Dispute',
  labour: 'Labour & Employment Matter',
  cyber: 'Cybercrime & Information Technology',
  business: 'Commercial & Business Contract',
  tenancy: 'Tenancy, Lease & Rent Matter',
  documents: 'Documentation, Stamp Duty & Registration',
  other: 'General Legal Assessment',
};

const RECOMMENDED_HELP_LABELS: Record<IntakeAssessment['recommended_help'], string> = {
  lawyer: 'Consult a Specialized Advocate',
  legal_aid: 'Free Legal Aid (DLSA / NALSA Helpline 15100)',
  police: 'Lodge Police FIR / Cyber Police Complaint',
  govt_department: 'Approach Consumer Forum or Concerned Authority',
  information_only: 'Informational Understanding / Pre-Litigation Review',
};

export function IntakeSummaryCard({ intake, language, i18n }: IntakeSummaryCardProps) {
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
      bg: 'bg-emerald-950/40',
      border: 'border-emerald-600/30',
      text: 'text-emerald-300',
    },
    medium: {
      label: i18n.urgencyMedium,
      bg: 'bg-amber-950/40',
      border: 'border-amber-600/30',
      text: 'text-amber-300',
    },
    high: {
      label: i18n.urgencyHigh,
      bg: 'bg-orange-950/40',
      border: 'border-orange-600/30',
      text: 'text-orange-300',
    },
    emergency: {
      label: i18n.urgencyEmergency,
      bg: 'bg-rose-950/50',
      border: 'border-rose-600/40',
      text: 'text-rose-300 animate-pulse',
    },
  };

  const urgencyBadge = urgencyConfig[intake.urgency] || urgencyConfig.medium;
  const categoryDisplayName = CATEGORY_NAMES[intake.category] || intake.category;
  const recommendedHelpLabel = RECOMMENDED_HELP_LABELS[intake.recommended_help] || intake.recommended_help;

  return (
    <div className="w-full mt-6 bg-[#070A10] border border-[rgba(201,164,106,0.25)] rounded-lg p-6 md:p-8 text-left shadow-[0_4px_30px_rgba(0,0,0,0.5)]">
      {/* Top Header with Category Badge and Urgency */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(201,164,106,0.15)] pb-5">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-[#C9A46A] block mb-1">
            {i18n.intakeSummaryTitle}
          </span>
          <h3 className="font-serif text-2xl font-medium text-[#F3EDE2]">
            {categoryDisplayName}
          </h3>
          {intake.lawyer_specialisation && (
            <span className="text-xs text-[#A39B8C] font-mono block mt-1">
              Field: {intake.lawyer_specialisation}
            </span>
          )}
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-xs text-[#A39B8C] font-medium">{i18n.urgencyLabel}:</span>
          <span
            className={`px-3 py-1 text-xs font-semibold uppercase tracking-wider rounded-full border ${urgencyBadge.bg} ${urgencyBadge.border} ${urgencyBadge.text}`}
          >
            {urgencyBadge.label}
          </span>
        </div>
      </div>

      {/* Summary Section */}
      <div className="py-5 border-b border-[rgba(201,164,106,0.12)]">
        <p className="text-[15px] leading-relaxed text-[#F3EDE2]/95">
          {intake.summary_en}
        </p>
      </div>

      {/* Facts Missing / Questions to Clarify */}
      {intake.facts_missing && intake.facts_missing.length > 0 && (
        <div className="py-5 border-b border-[rgba(201,164,106,0.12)]">
          <h4 className="text-xs font-mono uppercase tracking-wider text-[#C9A46A] mb-3">
            Key Information to Clarify for Legal Counsel
          </h4>
          <ul className="space-y-2">
            {intake.facts_missing.map((q, idx) => (
              <li key={idx} className="text-sm text-[#A39B8C] flex items-start space-x-2">
                <span className="text-[#C9A46A] font-serif mr-1">?</span>
                <span className="leading-snug">{q}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Interactive Document Checklist */}
      {intake.documents_needed && intake.documents_needed.length > 0 && (
        <div className="py-5 border-b border-[rgba(201,164,106,0.12)]">
          <h4 className="text-xs font-mono uppercase tracking-wider text-[#C9A46A] mb-3">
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
                      ? 'bg-[#C9A46A]/10 border-[#C9A46A]/40 text-[#F3EDE2]'
                      : 'bg-[#0A0E16]/40 border-[rgba(201,164,106,0.15)] text-[#A39B8C] hover:border-[#C9A46A]/30'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleDoc(idx)}
                    className="mt-0.5 rounded border-[#C9A46A]/40 text-[#C9A46A] focus:ring-[#C9A46A] bg-transparent"
                  />
                  <span className={`text-xs leading-snug ${isChecked ? 'line-through text-[#A39B8C]' : ''}`}>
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
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#C9A46A] block mb-1">
            {i18n.recommendedActionTitle}
          </span>
          <p className="text-sm text-[#F3EDE2] font-medium leading-relaxed">
            {recommendedHelpLabel}
          </p>
        </div>

        {/* Find a matching advocate button */}
        <Link
          href={`/discover?category=${encodeURIComponent(categoryDisplayName)}&lang=${language.shortCode}`}
          className="whitespace-nowrap px-6 py-3 rounded-full text-xs font-semibold uppercase tracking-wider bg-[#C9A46A] text-[#0A0E16] hover:bg-[#D9B77E] transition-all text-center focus:outline-none focus:ring-2 focus:ring-[#C9A46A] shadow-[0_0_20px_rgba(201,164,106,0.25)] flex items-center justify-center space-x-2"
        >
          <span>{i18n.findLawyerButton}</span>
          <span>→</span>
        </Link>
      </div>
    </div>
  );
}
