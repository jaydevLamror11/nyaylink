'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { SUPPORTED_LANGUAGES, LanguageInfo } from '@/lib/languages';

interface LanguageSelectorProps {
  currentLanguage: LanguageInfo;
  onSelectLanguage: (lang: LanguageInfo) => void;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  currentLanguage,
  onSelectLanguage,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label="Select conversation language"
        className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-[rgba(201,164,106,0.25)] bg-[rgba(10,14,22,0.8)] text-[#F3EDE2] text-[13px] sm:text-[14px] transition-all hover:border-[#C9A46A] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9A46A]"
      >
        <Globe className="w-3.5 h-3.5 text-[#C9A46A]" aria-hidden="true" />
        <span className="font-medium text-[#F3EDE2]">{currentLanguage.nativeName}</span>
        {currentLanguage.englishName !== currentLanguage.nativeName && (
          <span className="text-[#A39B8C] text-[11px] hidden sm:inline">({currentLanguage.englishName})</span>
        )}
        <ChevronDown className="w-3 h-3 text-[#C9A46A] opacity-75" aria-hidden="true" />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label="Supported Indian Languages"
          className="absolute left-0 sm:right-0 sm:left-auto mt-2 w-64 max-h-80 overflow-y-auto rounded-lg border border-[rgba(201,164,106,0.3)] bg-[#0A0E16] shadow-2xl py-1.5 z-50 focus:outline-none scrollbar-thin scrollbar-thumb-[rgba(201,164,106,0.3)]"
        >
          <div className="px-3 py-1 text-[11px] uppercase tracking-wider text-[#C9A46A] font-medium border-b border-[rgba(201,164,106,0.1)] mb-1">
            Select Language · भाषा चुनें
          </div>
          {SUPPORTED_LANGUAGES.map((lang) => {
            const isSelected = lang.code === currentLanguage.code;
            return (
              <button
                key={lang.code}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onSelectLanguage(lang);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 text-left text-[14px] transition-colors ${
                  isSelected
                    ? 'bg-[rgba(201,164,106,0.15)] text-[#C9A46A]'
                    : 'text-[#F3EDE2] hover:bg-[rgba(243,237,226,0.06)]'
                }`}
              >
                <div className="flex flex-col">
                  <span className="font-medium">{lang.nativeName}</span>
                  {lang.englishName !== lang.nativeName && (
                    <span className="text-[11px] text-[#A39B8C]">{lang.englishName}</span>
                  )}
                </div>
                {isSelected && <Check className="w-4 h-4 text-[#C9A46A]" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
