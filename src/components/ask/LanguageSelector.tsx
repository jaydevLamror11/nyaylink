'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { SUPPORTED_LANGUAGES, LanguageInfo } from '@/lib/languages';
import { useT } from '@/lib/i18n/locale';
import { chipClass } from '@/components/primitives/styles';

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
        className={chipClass(false, 'gap-2')}
      >
        <Globe className="w-3.5 h-3.5 text-bronze-deep" aria-hidden="true" />
        <span className="font-medium text-ink">{currentLanguage.nativeName}</span>
        {currentLanguage.englishName !== currentLanguage.nativeName && (
          <span className="text-muted text-caption hidden sm:inline">({currentLanguage.englishName})</span>
        )}
        <ChevronDown className="h-3.5 w-3.5 text-bronze-deep" aria-hidden="true" />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label={t('Supported Indian Languages')}
          className="nl-fade-in absolute right-0 z-50 mt-2 max-h-80 w-64 overflow-y-auto rounded-panel border border-line bg-raised py-1.5 shadow-lift"
        >
          <div className="px-3 pb-2 pt-1 text-caption text-muted border-b border-line-soft mb-1">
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
                className={`w-full flex min-h-11 items-center justify-between px-3 py-2 text-left text-small transition-colors ${
                  isSelected
                    ? 'bg-bronze/10 text-bronze-deep'
                    : 'text-ink hover:bg-sunk'
                }`}
              >
                <div className="flex flex-col">
                  <span className="font-medium">{lang.nativeName}</span>
                  {lang.englishName !== lang.nativeName && (
                    <span className="text-caption text-muted">{lang.englishName}</span>
                  )}
                </div>
                {isSelected && <Check className="w-4 h-4 text-bronze-deep" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
