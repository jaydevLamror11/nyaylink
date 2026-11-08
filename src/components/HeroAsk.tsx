'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Mic, ArrowRight } from 'lucide-react';

interface LanguageOption {
  code: string;
  label: string;
}

const LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'EN' },
  { code: 'hi', label: 'हिं' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'bn', label: 'বাংলা' },
];

export const HeroAsk: React.FC = () => {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [selectedLang, setSelectedLang] = useState('en');
  const [isFocused, setIsFocused] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    const searchParams = new URLSearchParams({
      q: query.trim(),
      lang: selectedLang,
    });
    router.push(`/ask?${searchParams.toString()}`);
  };

  return (
    <div className="w-full max-w-[520px] pointer-events-auto">
      <form onSubmit={handleSubmit} className="flex flex-col">
        {/* Label above: eyebrow style (Geist Sans, 12px, uppercase, letter-spacing 0.35em, muted color) */}
        <label
          htmlFor="legal-question-input"
          className="eyebrow-text block mb-2 select-none"
        >
          Ask a legal question
        </label>

        {/* One-line text input: transparent background, no box, just 1px ivory bottom border at 40% opacity that turns gold on focus */}
        <div
          className={`relative flex items-center w-full transition-colors duration-200 border-b pb-1 ${
            isFocused
              ? 'border-[#C9A46A]'
              : 'border-[rgba(243,237,226,0.4)]'
          }`}
        >
          <input
            id="legal-question-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder="Describe your situation in your own words"
            autoComplete="off"
            className="w-full bg-transparent py-2.5 pr-24 text-[18px] text-[#F3EDE2] placeholder-[#A39B8C]/70 outline-none font-normal"
          />

          {/* Inside the right end of the input: outline microphone icon (20px, muted), 40x40 square gold-bordered submit button */}
          <div className="absolute right-0 flex items-center gap-2.5">
            <button
              type="button"
              className="p-1 text-[#A39B8C] hover:text-[#F3EDE2] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9A46A]"
              aria-label="Voice question input"
              title="Voice question input"
              onClick={() => {
                const el = document.getElementById('legal-question-input');
                el?.focus();
              }}
            >
              <Mic className="w-5 h-5" aria-hidden="true" />
            </button>

            <button
              type="submit"
              className="w-10 h-10 shrink-0 rounded-[2px] border border-[#C9A46A] bg-transparent text-[#F3EDE2] flex items-center justify-center hover:bg-[#C9A46A] hover:text-[#0B0F17] transition-all duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9A46A]"
              aria-label="Submit legal question"
            >
              <ArrowRight className="w-4 h-4 text-current" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Below input: text-only language switcher "EN · हिं · தமிழ் · বাংলা", 13px, muted. Active is ivory with gold underline. */}
        <div className="flex items-center gap-2 mt-3.5 text-[13px] text-[#A39B8C]">
          {LANGUAGES.map((lang, index) => {
            const isActive = selectedLang === lang.code;
            return (
              <React.Fragment key={lang.code}>
                <button
                  type="button"
                  onClick={() => setSelectedLang(lang.code)}
                  className={`transition-colors py-0.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9A46A] ${
                    isActive
                      ? 'text-[#F3EDE2] border-b border-[#C9A46A]'
                      : 'text-[#A39B8C] hover:text-[#F3EDE2]'
                  }`}
                  aria-pressed={isActive}
                >
                  {lang.label}
                </button>
                {index < LANGUAGES.length - 1 && (
                  <span className="select-none text-[#A39B8C]/40" aria-hidden="true">
                    ·
                  </span>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Helper line under that, 12px muted: "Anonymous. No sign-up needed to ask." */}
        <p className="mt-2 text-[12px] text-[#A39B8C] tracking-[0.01em]">
          Anonymous. No sign-up needed to ask.
        </p>
      </form>
    </div>
  );
};
