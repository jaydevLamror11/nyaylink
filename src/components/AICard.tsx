'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Mic } from 'lucide-react';
import { useT } from '@/lib/i18n/locale';
import styles from './Hero.module.css';

interface LanguageChip {
  name: string;
  code: string;
}

const CHIPS: LanguageChip[] = [
  { name: 'हिंदी', code: 'hi' },
  { name: 'English', code: 'en' },
  { name: 'தமிழ்', code: 'ta' },
  { name: 'বাংলা', code: 'bn' },
];

export const AICard: React.FC<{ advocate?: boolean }> = ({ advocate = false }) => {
  const t = useT();
  const router = useRouter();

  const handleLanguageSelect = (lang: string) => {
    router.push(`/ask?lang=${lang}`);
  };

  const handleVoiceClick = () => {
    router.push('/ask?voice=1');
  };

  return (
    <div
      data-nl="ai-card"
      className={`${styles.panel} pointer-events-auto flex flex-col justify-between gap-5 transition-transform duration-300 hover:scale-[1.01]`}
    >
      {/* Top row: Sparkle icon + Title/Subtitle on left, Circular Gold Mic on right */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-[clamp(26px,2.2vw,30px)] h-[clamp(26px,2.2vw,30px)] shrink-0 flex items-center justify-center text-gold" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none" className="w-full h-full">
              <path
                d="M 16 1 C 16 8, 22 15, 30 15 C 22 15, 16 22, 16 29 C 16 22, 10 15, 2 15 C 10 15, 16 8, 16 1 Z"
                fill="#C9A46A"
              />
              <path
                d="M 26 3 C 26 5, 27.5 7, 30 7 C 27.5 7, 26 9, 26 11 C 26 9, 24.5 7, 22 7 C 24.5 7, 26 5, 26 3 Z"
                fill="#E9CFA0"
              />
              <path
                d="M 6 22 C 6 23.5, 7.5 25, 9.5 25 C 7.5 25, 6 26.5, 6 28 C 6 26.5, 4.5 25, 2.5 25 C 4.5 25, 6 23.5, 6 22 Z"
                fill="#E9CFA0"
              />
            </svg>
          </div>

          <div className="flex flex-col">
            <h3
              data-nl="card-title"
              className="text-[clamp(18px,1.6vw,21px)] font-medium text-cream tracking-[-0.01em] leading-tight"
            >
              {advocate ? t('Get information') : t('Ask NyayLink AI')}
            </h3>
            <p
              data-nl="card-sub"
              className="text-[clamp(13px,1.15vw,14px)] text-cream/80 font-normal leading-normal mt-0.5"
            >
              {advocate ? t('Get general legal information in your language.') : t('Get instant legal guidance in your language.')}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleVoiceClick}
          className="w-[clamp(48px,4vw,56px)] h-[clamp(48px,4vw,56px)] shrink-0 rounded-full flex items-center justify-center transition-transform duration-200 hover:scale-105 active:scale-95"
          style={{
            background: 'radial-gradient(circle at 40% 40%, #F1D7A1 0%, #C9A46A 100%)',
            boxShadow: '0 0 20px rgba(201, 164, 106, 0.4)',
          }}
          aria-label={t('Voice Legal Guidance')}
          title={t('Speak to NyayLink AI')}
        >
          <Mic className="w-6 h-6 text-night" strokeWidth={2.4} aria-hidden="true" />
        </button>
      </div>

      {/* Bottom row: Four language chips */}
      <div className="grid grid-cols-4 gap-1 sm:gap-2">
        {CHIPS.map((chip) => (
          <button
            key={chip.code}
            type="button"
            onClick={() => handleLanguageSelect(chip.code)}
            className="min-h-11 min-w-0 gap-1 rounded-full border border-white/[0.12] bg-white/5 px-0.5 text-cream flex items-center justify-center text-[clamp(12px,1vw,14px)] font-normal transition-colors duration-200 hover:bg-white/10 hover:border-gold/50"
          >
            <span>{chip.name}</span>
            <span aria-hidden="true" className="hidden text-gold-soft text-[13px] font-medium leading-none select-none min-[380px]:inline">
              &rarr;
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
