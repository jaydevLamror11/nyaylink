'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';

function DiscoverContent() {
  const searchParams = useSearchParams();
  const category = searchParams.get('category') || 'All Legal Practice Areas';
  const lang = searchParams.get('lang') || 'en';

  const mockAdvocates = [
    {
      id: 'adv_1',
      name: 'Adv. Ananya Sharma',
      experience: '14 years practice',
      court: 'Delhi High Court & Supreme Court',
      barCouncil: 'D/1482/2010',
      languages: ['Hindi', 'English', 'Punjabi'],
      specialization: ['Property Law', 'Civil Disputes', 'Real Estate (RERA)'],
      rating: '4.9/5',
      consultationFormat: 'In-Person & Video Consultation',
    },
    {
      id: 'adv_2',
      name: 'Adv. Rajeshwar Rao',
      experience: '18 years practice',
      court: 'High Court of Judicature & City Civil Court',
      barCouncil: 'TS/891/2006',
      languages: ['Telugu', 'Hindi', 'English'],
      specialization: ['Cheque Bounce (S.138)', 'Commercial Law', 'Consumer Disputes'],
      rating: '4.8/5',
      consultationFormat: 'In-Person & Phone Consultation',
    },
    {
      id: 'adv_3',
      name: 'Adv. Meenakshi Sundaram',
      experience: '11 years practice',
      court: 'Madras High Court & DRT',
      barCouncil: 'MS/2041/2013',
      languages: ['Tamil', 'English', 'Hindi'],
      specialization: ['Family Law', 'Labour & Service Matters', 'Consumer Protection'],
      rating: '4.9/5',
      consultationFormat: 'In-Person & Video Consultation',
    },
    {
      id: 'adv_4',
      name: 'Adv. Vikramjit Singh Bhasin',
      experience: '16 years practice',
      court: 'Punjab & Haryana High Court',
      barCouncil: 'PH/1129/2008',
      languages: ['Punjabi', 'Hindi', 'English', 'Urdu'],
      specialization: ['Criminal Defense', 'Cyber Crime', 'Bail & Revisions'],
      rating: '4.85/5',
      consultationFormat: 'In-Person & Video Consultation',
    },
  ];

  return (
    <div className="min-h-screen bg-[#0A0E16] text-[#F3EDE2] font-sans selection:bg-[#C9A46A]/30">
      {/* Header */}
      <header className="w-full border-b border-[rgba(201,164,106,0.15)] bg-[#0A0E16]/90 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 md:px-8 h-20 flex items-center justify-between">
          <Link href="/" className="flex items-center space-x-3 group">
            <div className="w-9 h-9 rounded-full border border-[#C9A46A] flex items-center justify-center group-hover:bg-[#C9A46A]/10 transition-colors">
              <svg
                className="w-5 h-5 text-[#E9CFA0]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="M12 8v8M9 11l3-2 3 2" />
              </svg>
            </div>
            <div className="flex flex-col">
              <span className="font-serif text-2xl font-medium tracking-tight text-[#E9CFA0]">
                NyayLink
              </span>
              <span className="text-[10px] font-mono tracking-[0.25em] text-[#C9A46A] uppercase -mt-1">
                Advocate Network
              </span>
            </div>
          </Link>

          <Link
            href="/ask"
            className="text-xs font-semibold uppercase tracking-wider px-4 py-2 rounded-full border border-[#C9A46A] text-[#E9CFA0] hover:bg-[#C9A46A]/20 transition-all"
          >
            ← Back to Intake Desk
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 md:px-8 py-10">
        {/* Breadcrumb & Filter Banner */}
        <div className="mb-8">
          <div className="flex items-center space-x-2 text-xs font-mono uppercase tracking-[0.2em] text-[#C9A46A] mb-2">
            <span>Verified Advocates</span>
            <span>/</span>
            <span>Pre-Consultation Match</span>
          </div>
          <h1 className="font-serif text-3xl md:text-4xl font-medium text-[#F3EDE2] mb-3">
            Matching Legal Advocates
          </h1>
          <p className="text-sm text-[#A39B8C] max-w-2xl leading-relaxed">
            Based on your pre-consultation intake assessment for{' '}
            <span className="text-[#E9CFA0] font-medium border-b border-[#C9A46A]/40 pb-0.5">
              {category}
            </span>
            , these Bar Council-verified advocates specialize in your matter.
          </p>
        </div>

        {/* Advocates Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {mockAdvocates.map((adv) => (
            <div
              key={adv.id}
              className="bg-[#070A10] border border-[rgba(201,164,106,0.22)] rounded-lg p-6 md:p-7 text-left shadow-xl hover:border-[#C9A46A]/50 transition-all flex flex-col justify-between"
            >
              <div>
                {/* Header */}
                <div className="flex items-start justify-between border-b border-[rgba(201,164,106,0.12)] pb-4 mb-4">
                  <div>
                    <h3 className="font-serif text-2xl font-medium text-[#F3EDE2]">
                      {adv.name}
                    </h3>
                    <p className="text-xs text-[#A39B8C] mt-1 font-mono">
                      {adv.court} • {adv.experience}
                    </p>
                  </div>
                  <span className="text-xs font-mono px-2 py-1 rounded bg-[#0A0E16] text-[#C9A46A] border border-[#C9A46A]/30">
                    {adv.barCouncil}
                  </span>
                </div>

                {/* Practice areas */}
                <div className="mb-4">
                  <span className="text-[11px] font-mono uppercase text-[#A39B8C] block mb-2">
                    Key Practice Areas
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {adv.specialization.map((spec, idx) => (
                      <span
                        key={idx}
                        className="text-xs bg-[#141A24] text-[#E9CFA0] px-2.5 py-1 rounded border border-[rgba(201,164,106,0.15)]"
                      >
                        {spec}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Languages & Format */}
                <div className="text-xs text-[#A39B8C] space-y-1 mb-6">
                  <div>
                    <strong className="text-[#F3EDE2]/80">Languages:</strong>{' '}
                    {adv.languages.join(', ')}
                  </div>
                  <div>
                    <strong className="text-[#F3EDE2]/80">Consultation:</strong>{' '}
                    {adv.consultationFormat}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="pt-4 border-t border-[rgba(201,164,106,0.12)] flex items-center justify-between">
                <span className="text-xs text-[#C9A46A] font-medium flex items-center space-x-1">
                  <span>★</span>
                  <span>{adv.rating} Verified Advocate</span>
                </span>
                <button
                  type="button"
                  onClick={() => alert(`Connecting with ${adv.name}…`)}
                  className="px-5 py-2 rounded-full text-xs font-semibold uppercase tracking-wider bg-[#C9A46A] text-[#0A0E16] hover:bg-[#D9B77E] transition-all"
                >
                  Book Consultation →
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

export default function DiscoverPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0A0E16] flex items-center justify-center text-[#C9A46A]">
          Loading advocate network…
        </div>
      }
    >
      <DiscoverContent />
    </Suspense>
  );
}
