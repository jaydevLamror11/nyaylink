'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { SUPPORTED_LANGUAGES, LanguageInfo } from '@/lib/languages';
import { useT } from '@/lib/i18n/locale';

interface LanguageSelectorProps {
  currentLanguage: LanguageInfo;
  onSelectLanguage: (lang: LanguageInfo) => void;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  currentLanguage,
  onSelectLanguage,
}) => {
  const t = useT();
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
        aria-label={t('Select conversation language')}
        className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-[rgba(143,106,42,0.25)] bg-white text-[#1F1A12] text-[13px] sm:text-[14px] transition-all hover:border-[#8F6A2A] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#8F6A2A]"
      >
        <Globe className="w-3.5 h-3.5 text-[#8F6A2A]" aria-hidden="true" />
        <span className="font-medium text-[#1F1A12]">{currentLanguage.nativeName}</span>
        {currentLanguage.englishName !== currentLanguage.nativeName && (
          <span className="text-[#6A6154] text-[11px] hidden sm:inline">({currentLanguage.englishName})</span>
        )}
        <ChevronDown className="w-3 h-3 text-[#8F6A2A] opacity-75" aria-hidden="true" />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label={t('Supported Indian Languages')}
          className="absolute left-0 sm:right-0 sm:left-auto mt-2 w-64 max-h-80 overflow-y-auto rounded-lg border border-[rgba(143,106,42,0.3)] bg-[#FAF6EE] shadow-2xl py-1.5 z-50 focus:outline-none scrollbar-thin scrollbar-thumb-[rgba(143,106,42,0.3)]"
        >
          <div className="px-3 py-1 text-[11px] uppercase tracking-wider text-[#8F6A2A] font-medium border-b border-[rgba(143,106,42,0.1)] mb-1">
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
                    ? 'bg-[rgba(143,106,42,0.15)] text-[#8F6A2A]'
                    : 'text-[#1F1A12] hover:bg-[rgba(31,26,18,0.06)]'
                }`}
              >
                <div className="flex flex-col">
                  <span className="font-medium">{lang.nativeName}</span>
                  {lang.englishName !== lang.nativeName && (
                    <span className="text-[11px] text-[#6A6154]">{lang.englishName}</span>
                  )}
                </div>
                {isSelected && <Check className="w-4 h-4 text-[#8F6A2A]" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
