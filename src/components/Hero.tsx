'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mic, ArrowRight, Home, Briefcase, Users, ChevronDown, FileText } from 'lucide-react';
import { useT, useLocale } from '@/lib/i18n/locale';
import { PixelArtwork } from '@/components/decorative/PixelArtwork';
import { CourtTabs } from '@/components/decorative/CourtTabs';

type ShowcaseTab = 'ask' | 'find' | 'case';

interface EverydayCategory {
  id: string;
  label: string;
  icon: typeof Home;
  query: string;
}

const EVERYDAY_CATEGORIES: EverydayCategory[] = [
  { id: 'property', label: 'Rent & property', icon: Home, query: 'deposit or rent agreement' },
  { id: 'labour', label: 'Work & salary', icon: Briefcase, query: 'unpaid salary or notice period' },
  { id: 'family', label: 'Family matters', icon: Users, query: 'maintenance or custody' },
  { id: 'consumer', label: 'Consumer & refunds', icon: FileText, query: 'defective product or refund' },
];

const EXAMPLE_QUESTIONS: Record<string, string[]> = {
  hi: [
    'मेरा डिपॉज़िट वापस कैसे मिलेगा?',
    'कंपनी नोटिस पीरियड की सैलरी नहीं दे रही',
    'ख़राब सामान का रिफंड कैसे प्राप्त करें',
  ],
  en: [
    'My landlord has not returned my security deposit',
    'Company withholding final salary after resignation',
    'Consumer refund not issued for damaged item',
  ],
};

export const Hero: React.FC = () => {
  const t = useT();
  const { locale } = useLocale();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<ShowcaseTab>('ask');
  const [questionText, setQuestionText] = useState(
    locale === 'hi' ? 'मेरा डिपॉज़िट वापस कैसे मिलेगा?' : 'My landlord has not returned my security deposit.'
  );
  const [selectedLang, setSelectedLang] = useState(locale === 'hi' ? 'hi' : 'en');

  const handleStartReview = (e: React.FormEvent) => {
    e.preventDefault();
    const q = questionText.trim();
    if (q) {
      router.push(`/ask?q=${encodeURIComponent(q)}&lang=${selectedLang}`);
    } else {
      router.push(`/ask?lang=${selectedLang}`);
    }
  };

  const handleVoiceClick = () => {
    router.push(`/ask?voice=1&lang=${selectedLang}`);
  };

  return (
    <section
      id="home"
      aria-label={t('NyayLink Overview')}
      className="relative w-full bg-paper pt-8 pb-14 md:pt-10 md:pb-20 overflow-hidden"
    >
      <div className="mx-auto w-full max-w-[1360px] px-5 sm:px-8 xl:px-12">
        {/* =========================================================================
            CENTERED EDITORIAL HERO (Proportioned to 96-108px on Desktop)
            ========================================================================= */}
        <div className="mx-auto max-w-4xl text-center">
          {/* Eyebrow */}
          <p
            data-nl="hero-eyebrow"
            className="text-[12px] sm:text-[13px] uppercase tracking-[0.22em] font-medium text-brass-deep mb-3"
          >
            {t('LEGAL HELP, IN YOUR LANGUAGE')}
          </p>

          {/* Large Hero Headline: 96-108px at desktop with strong serif weight */}
          <h1 className="font-display text-forest text-[clamp(44px,6.8vw,102px)] leading-[1.02] tracking-[-0.025em] font-semibold">
            {t('A clearer path')} <br />
            {t('to legal help.')}
          </h1>

          {/* Subtitle */}
          <p className="mt-4 sm:mt-5 text-[clamp(16px,1.5vw,21px)] text-ink-soft max-w-2xl mx-auto font-normal leading-relaxed">
            {t('Understand your options. Find an advocate. Take the next step.')}
          </p>

          {/* Dual Action CTAs: proportioned to headline */}
          <div className="mt-6 sm:mt-7 flex flex-wrap items-center justify-center gap-3.5 sm:gap-4">
            <Link
              href="/ask"
              className="inline-flex select-none items-center justify-center gap-2 rounded-control font-medium transition-colors bg-forest hover:bg-forest-deep text-white px-8 py-3.5 text-[16px] shadow-sm"
            >
              <span>{t('Ask a legal question')}</span>
            </Link>

            <Link
              href="/discover"
              className="inline-flex select-none items-center justify-center gap-2 rounded-control font-medium transition-colors border border-line-strong bg-raised hover:bg-sunk hover:border-forest/40 text-forest px-8 py-3.5 text-[16px] shadow-xs"
            >
              <span>{t('Find an advocate')}</span>
            </Link>
          </div>

          {/* Subtitle caption */}
          <p className="mt-2.5 text-[13px] sm:text-[14px] text-muted">
            {t('Speak or type in Hindi, English and more')}
          </p>
        </div>

        {/* =========================================================================
            BROAD TABBED PRODUCT SHOWCASE CARD (1,260px wide, ~44px gutters)
            ========================================================================= */}
        <div className="mt-8 md:mt-11 lg:mt-12 mx-auto max-w-[1260px]">
          {/* Integrated tab bar header with CourtTabs on right edge */}
          <div className="flex items-end justify-between px-2 sm:px-4">
            {/* Left showcase tab pills */}
            <div
              role="tablist"
              aria-label={t('Showcase Tabs')}
              className="flex items-center gap-1.5 sm:gap-2 pb-2.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'ask'}
                onClick={() => setActiveTab('ask')}
                className={`px-5 py-2 text-[14px] sm:text-[15px] font-medium rounded-full transition-colors duration-base ${
                  activeTab === 'ask'
                    ? 'bg-forest text-white shadow-xs'
                    : 'bg-transparent text-ink-soft hover:text-forest'
                }`}
              >
                {t('Ask in your language')}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'find'}
                onClick={() => setActiveTab('find')}
                className={`px-5 py-2 text-[14px] sm:text-[15px] font-medium rounded-full transition-colors duration-base ${
                  activeTab === 'find'
                    ? 'bg-forest text-white shadow-xs'
                    : 'bg-transparent text-ink-soft hover:text-forest'
                }`}
              >
                {t('Find an advocate')}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'case'}
                onClick={() => setActiveTab('case')}
                className={`hidden sm:inline-block px-5 py-2 text-[14px] sm:text-[15px] font-medium rounded-full transition-colors duration-base ${
                  activeTab === 'case'
                    ? 'bg-forest text-white shadow-xs'
                    : 'bg-transparent text-ink-soft hover:text-forest'
                }`}
              >
                {t('Your case, organised')}
              </button>
            </div>

            {/* Subtle court-file tab silhouettes on right edge */}
            <CourtTabs className="hidden sm:flex mb-[1px]" />
          </div>

          {/* Main Showcase Panel: Off-white panel, subtle line border */}
          <div className="relative rounded-[22px] sm:rounded-[26px] border border-line bg-raised p-4 sm:p-6 lg:p-7 shadow-paper">
            {activeTab === 'ask' && (
              <div className="grid gap-6 lg:gap-8 lg:grid-cols-[1.1fr_1.25fr] items-center">
                {/* Left: Pixel Mosaic Artwork Panel matching 1.9:1 mockup */}
                <div className="relative w-full aspect-[1.9/1] rounded-xl sm:rounded-2xl overflow-hidden border border-line shadow-xs bg-[#0F221B]">
                  <PixelArtwork variant="showcase" className="w-full h-full" />
                </div>

                {/* Right: Interactive Intake Question Card */}
                <div className="flex flex-col justify-center px-1 sm:px-3">
                  <h2 className="font-display text-forest text-[26px] sm:text-[32px] font-normal leading-tight">
                    {t('Start with your question')}
                  </h2>

                  <form onSubmit={handleStartReview} className="mt-4 sm:mt-5 space-y-4">
                    {/* Input box matching Mockup 1 */}
                    <div className="rounded-xl border border-line-strong bg-paper/70 p-4 sm:p-5 focus-within:border-forest focus-within:bg-raised transition-colors shadow-xs">
                      <textarea
                        value={questionText}
                        onChange={(e) => setQuestionText(e.target.value)}
                        placeholder={t('Speak or type your question in your own words…')}
                        rows={3}
                        className="w-full resize-none bg-transparent text-[16px] sm:text-[17px] text-ink placeholder:text-muted focus:outline-none leading-relaxed"
                      />

                      {/* Bottom tools inside question box */}
                      <div className="mt-4 pt-3.5 border-t border-line-soft flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          {/* Microphone Button */}
                          <button
                            type="button"
                            onClick={handleVoiceClick}
                            className="flex h-10 w-10 items-center justify-center rounded-full bg-sage text-forest hover:bg-sage-deep transition-colors shadow-xs"
                            title={t('Speak to NyayLink')}
                            aria-label={t('Voice input')}
                          >
                            <Mic className="h-4.5 w-4.5" />
                          </button>

                          <span className="h-4 w-px bg-line-strong" aria-hidden />

                          {/* Language selector pill */}
                          <div className="relative inline-flex items-center">
                            <select
                              value={selectedLang}
                              onChange={(e) => setSelectedLang(e.target.value)}
                              className="appearance-none rounded-full border border-line bg-raised py-1.5 pl-3.5 pr-8 text-[13px] font-medium text-forest hover:border-forest/40 focus:outline-none cursor-pointer"
                            >
                              <option value="hi">हिंदी (Hindi)</option>
                              <option value="en">English</option>
                              <option value="ta">தமிழ் (Tamil)</option>
                              <option value="bn">বাংলা (Bengali)</option>
                              <option value="te">తెలుగు (Telugu)</option>
                              <option value="mr">मराठी (Marathi)</option>
                            </select>
                            <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-muted" />
                          </div>
                        </div>

                        {/* Submit button */}
                        <button
                          type="submit"
                          className="group inline-flex items-center gap-2 rounded-control bg-forest px-5 py-2.5 text-[14px] font-medium text-white hover:bg-forest-deep transition-colors shadow-xs"
                        >
                          <span>{t('Review your question')}</span>
                          <ArrowRight className="h-4 w-4 transition-transform duration-base group-hover:translate-x-1" />
                        </button>
                      </div>
                    </div>

                    {/* Example questions to help people begin */}
                    <div className="flex flex-wrap items-center gap-2 pt-1 text-caption text-muted">
                      <span className="font-medium text-ink-soft">{t('Try asking:')}</span>
                      {(EXAMPLE_QUESTIONS[selectedLang] || EXAMPLE_QUESTIONS.en).map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => setQuestionText(q)}
                          className="rounded-full border border-line bg-paper px-3 py-1 text-caption text-forest hover:border-forest/50 hover:bg-sage/40 transition-colors"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </form>
                </div>
              </div>
            )}

            {activeTab === 'find' && (
              <div className="grid gap-6 lg:gap-8 lg:grid-cols-[1.1fr_1.25fr] items-center py-2">
                <div className="relative w-full aspect-[16/10] sm:aspect-[16/10.5] rounded-xl sm:rounded-2xl overflow-hidden border border-line shadow-xs bg-[#0F221B]">
                  <PixelArtwork variant="intake" className="w-full h-full" />
                </div>
                <div className="flex flex-col justify-center px-1 sm:px-3">
                  <h2 className="font-display text-forest text-[26px] sm:text-[32px] font-normal leading-tight">
                    {t('Verified Bar Council Advocates')}
                  </h2>
                  <p className="mt-3 text-[15px] sm:text-[16px] text-ink-soft leading-relaxed">
                    {t('Browse advocates with factual profiles, indicative fees, and verified enrollment. Never paid placement or ads.')}
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Link
                      href="/discover"
                      className="group inline-flex items-center gap-2 rounded-control bg-forest px-6 py-3 text-[14px] font-medium text-white hover:bg-forest-deep transition-colors shadow-xs"
                    >
                      <span>{t('Explore advocate directory')}</span>
                      <ArrowRight className="h-4 w-4 transition-transform duration-base group-hover:translate-x-1" />
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'case' && (
              <div className="grid gap-6 lg:gap-8 lg:grid-cols-[1.1fr_1.25fr] items-center py-2">
                <div className="relative w-full aspect-[16/10] sm:aspect-[16/10.5] rounded-xl sm:rounded-2xl overflow-hidden border border-line shadow-xs bg-[#0F221B]">
                  <PixelArtwork variant="banner" className="w-full h-full" />
                </div>
                <div className="flex flex-col justify-center px-1 sm:px-3">
                  <h2 className="font-display text-forest text-[26px] sm:text-[32px] font-normal leading-tight">
                    {t('A place for every case file')}
                  </h2>
                  <p className="mt-3 text-[15px] sm:text-[16px] text-ink-soft leading-relaxed">
                    {t('Keep pleadings, rental agreements, notice drafts and hearing dates organised in one secure vault.')}
                  </p>
                  <div className="mt-6">
                    <Link
                      href="/account"
                      className="group inline-flex items-center gap-2 rounded-control bg-forest px-6 py-3 text-[14px] font-medium text-white hover:bg-forest-deep transition-colors shadow-xs"
                    >
                      <span>{t('Open your workspace')}</span>
                      <ArrowRight className="h-4 w-4 transition-transform duration-base group-hover:translate-x-1" />
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* =========================================================================
            EVERYDAY LEGAL CATEGORIES PILLS (Matching Mockup 1)
            ========================================================================= */}
        <div className="mt-12 md:mt-16 text-center">
          <h2 className="font-display text-forest text-[24px] sm:text-[28px] font-normal">
            {t('Legal questions start with everyday life.')}
          </h2>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5">
            {EVERYDAY_CATEGORIES.map((cat) => (
              <Link
                key={cat.id}
                href={`/discover?category=${cat.id}`}
                className="group inline-flex items-center gap-2.5 rounded-control border border-line bg-raised px-4 py-2.5 text-[14px] font-normal text-ink transition-all duration-base hover:border-forest hover:bg-sage/40 hover:text-forest shadow-xs"
              >
                <div className="w-5 h-5 flex items-center justify-center shrink-0 text-forest transition-transform duration-200 group-hover:scale-110">
                  <cat.icon className="h-4 w-4" />
                </div>
                <span>{t(cat.label)}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
