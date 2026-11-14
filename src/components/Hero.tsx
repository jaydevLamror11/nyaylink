'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mic, ArrowRight, Home, Briefcase, Users, ChevronDown, FileText } from 'lucide-react';
import { useT, useLocale } from '@/lib/i18n/locale';
import { buttonClass } from '@/components/primitives/styles';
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
      className="relative w-full bg-paper pt-12 pb-16 md:pt-16 md:pb-24 overflow-hidden"
    >
      <div className="mx-auto w-full max-w-wide px-5 sm:px-8 xl:px-10">
        {/* =========================================================================
            CENTERED EDITORIAL HERO
            ========================================================================= */}
        <div className="mx-auto max-w-3xl text-center">
          {/* Eyebrow */}
          <p
            data-nl="hero-eyebrow"
            className="text-[12px] sm:text-[13px] uppercase tracking-[0.2em] font-medium text-brass mb-4"
          >
            {t('LEGAL HELP, IN YOUR LANGUAGE')}
          </p>

          {/* Heading */}
          <h1 className="font-display text-forest text-[clamp(40px,6vw,72px)] leading-[1.08] tracking-[-0.015em] font-normal">
            {t('A clearer path')} <br />
            {t('to legal help.')}
          </h1>

          {/* Subtitle */}
          <p className="mt-5 text-body sm:text-lead text-ink-soft max-w-xl mx-auto font-normal">
            {t('Understand your options. Find an advocate. Take the next step.')}
          </p>

          {/* Dual Action CTAs */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            <Link
              href="/ask"
              className={buttonClass({
                variant: 'primary',
                size: 'lg',
                className: '!bg-forest hover:!bg-forest-deep text-white px-7 py-3.5 rounded-control shadow-sm',
              })}
            >
              <span>{t('Ask a legal question')}</span>
            </Link>

            <Link
              href="/discover"
              className="inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-control font-medium transition-colors duration-base border border-line-strong bg-raised px-7 py-3.5 text-body text-forest hover:bg-sunk hover:border-forest/40 shadow-xs"
            >
              <span>{t('Find an advocate')}</span>
            </Link>
          </div>

          {/* Subtitle caption */}
          <p className="mt-3.5 text-caption text-muted">
            {t('Speak or type in Hindi, English and more')}
          </p>
        </div>

        {/* =========================================================================
            TABBED PRODUCT SHOWCASE CARD (Matching Mockup 1)
            ========================================================================= */}
        <div className="mt-12 md:mt-16 mx-auto max-w-5xl">
          {/* Tab bar header with CourtTabs on right edge */}
          <div className="flex items-end justify-between px-2 sm:px-4">
            {/* Left showcase tab pills */}
            <div
              role="tablist"
              aria-label={t('Showcase Tabs')}
              className="flex items-center gap-1.5 sm:gap-2 pb-2"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'ask'}
                onClick={() => setActiveTab('ask')}
                className={`px-4 sm:px-5 py-2 text-small font-medium rounded-full transition-colors duration-base ${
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
                className={`px-4 sm:px-5 py-2 text-small font-medium rounded-full transition-colors duration-base ${
                  activeTab === 'find'
                    ? 'bg-forest text-white shadow-xs'
                    : 'text-ink-soft hover:text-forest'
                }`}
              >
                {t('Find an advocate')}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'case'}
                onClick={() => setActiveTab('case')}
                className={`hidden sm:inline-block px-4 sm:px-5 py-2 text-small font-medium rounded-full transition-colors duration-base ${
                  activeTab === 'case'
                    ? 'bg-forest text-white shadow-xs'
                    : 'text-ink-soft hover:text-forest'
                }`}
              >
                {t('Your case, organised')}
              </button>
            </div>

            {/* Overlapping CourtTabs silhouette on right edge */}
            <CourtTabs className="hidden sm:flex mb-[1px]" />
          </div>

          {/* Card Body */}
          <div className="relative rounded-sheet border border-line bg-raised p-4 sm:p-7 shadow-paper">
            {activeTab === 'ask' && (
              <div className="grid gap-6 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1.4fr)] items-center">
                {/* Left: Pixel Artwork Panel */}
                <div className="relative w-full aspect-[16/10] sm:aspect-[16/11] rounded-panel overflow-hidden border border-line shadow-xs bg-[#152B23]">
                  <PixelArtwork variant="showcase" className="w-full h-full" />
                </div>

                {/* Right: Interactive Intake Card */}
                <div className="flex flex-col justify-center px-1 sm:px-3">
                  <h2 className="font-display text-forest text-h2 font-normal leading-tight">
                    {t('Start with your question')}
                  </h2>

                  <form onSubmit={handleStartReview} className="mt-5 space-y-4">
                    {/* Input box */}
                    <div className="rounded-panel border border-line bg-paper/60 p-3.5 focus-within:border-forest focus-within:bg-raised transition-colors">
                      <textarea
                        value={questionText}
                        onChange={(e) => setQuestionText(e.target.value)}
                        placeholder={t('Speak or type your question in your own words…')}
                        rows={3}
                        className="w-full resize-none bg-transparent text-body text-ink placeholder:text-muted focus:outline-none"
                      />

                      {/* Bottom tools inside question box */}
                      <div className="mt-3 pt-3 border-t border-line-soft flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          {/* Microphone Button */}
                          <button
                            type="button"
                            onClick={handleVoiceClick}
                            className="flex h-9 w-9 items-center justify-center rounded-full bg-sage text-forest hover:bg-sage-deep transition-colors"
                            title={t('Speak to NyayLink')}
                            aria-label={t('Voice input')}
                          >
                            <Mic className="h-4 w-4" />
                          </button>

                          <span className="h-4 w-px bg-line-strong" aria-hidden />

                          {/* Language selector pill */}
                          <div className="relative inline-flex items-center">
                            <select
                              value={selectedLang}
                              onChange={(e) => setSelectedLang(e.target.value)}
                              className="appearance-none rounded-full border border-line bg-raised py-1 pl-3 pr-7 text-caption font-medium text-forest hover:border-forest/40 focus:outline-none cursor-pointer"
                            >
                              <option value="hi">हिंदी (Hindi)</option>
                              <option value="en">English</option>
                              <option value="ta">தமிழ் (Tamil)</option>
                              <option value="bn">বাংলা (Bengali)</option>
                              <option value="te">తెలుగు (Telugu)</option>
                              <option value="mr">मराठी (Marathi)</option>
                            </select>
                            <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-muted" />
                          </div>
                        </div>

                        {/* Submit button */}
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1.5 rounded-control bg-forest px-4 py-2 text-small font-medium text-white hover:bg-forest-deep transition-colors shadow-xs"
                        >
                          <span>{t('Review your question')}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {activeTab === 'find' && (
              <div className="grid gap-6 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1.4fr)] items-center py-4">
                <div className="relative w-full aspect-[16/10] sm:aspect-[16/11] rounded-panel overflow-hidden border border-line shadow-xs bg-[#152B23]">
                  <PixelArtwork variant="intake" className="w-full h-full" />
                </div>
                <div className="flex flex-col justify-center px-1 sm:px-3">
                  <h2 className="font-display text-forest text-h2 font-normal leading-tight">
                    {t('Verified Bar Council Advocates')}
                  </h2>
                  <p className="mt-3 text-small text-ink-soft">
                    {t('Browse advocates with factual profiles, indicative fees, and verified enrollment. Never paid placement or ads.')}
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Link
                      href="/discover"
                      className="inline-flex items-center gap-2 rounded-control bg-forest px-5 py-2.5 text-small font-medium text-white hover:bg-forest-deep transition-colors shadow-xs"
                    >
                      <span>{t('Explore advocate directory')}</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'case' && (
              <div className="grid gap-6 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1.4fr)] items-center py-4">
                <div className="relative w-full aspect-[16/10] sm:aspect-[16/11] rounded-panel overflow-hidden border border-line shadow-xs bg-[#152B23]">
                  <PixelArtwork variant="banner" className="w-full h-full" />
                </div>
                <div className="flex flex-col justify-center px-1 sm:px-3">
                  <h2 className="font-display text-forest text-h2 font-normal leading-tight">
                    {t('A place for every case file')}
                  </h2>
                  <p className="mt-3 text-small text-ink-soft">
                    {t('Keep pleadings, rental agreements, notice drafts and hearing dates organised in one secure vault.')}
                  </p>
                  <div className="mt-6">
                    <Link
                      href="/account"
                      className="inline-flex items-center gap-2 rounded-control bg-forest px-5 py-2.5 text-small font-medium text-white hover:bg-forest-deep transition-colors shadow-xs"
                    >
                      <span>{t('Open your workspace')}</span>
                      <ArrowRight className="h-4 w-4" />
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
        <div className="mt-14 md:mt-20 text-center">
          <h2 className="font-display text-forest text-h2 font-normal">
            {t('Legal questions start with everyday life.')}
          </h2>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5">
            {EVERYDAY_CATEGORIES.map((cat) => (
              <Link
                key={cat.id}
                href={`/discover?category=${cat.id}`}
                className="group inline-flex items-center gap-2.5 rounded-control border border-line bg-raised px-4 py-2.5 text-small font-normal text-ink transition-all duration-base hover:border-forest hover:bg-sage/40 hover:text-forest shadow-xs"
              >
                <cat.icon className="h-4 w-4 text-forest transition-colors group-hover:text-forest" />
                <span>{t(cat.label)}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
