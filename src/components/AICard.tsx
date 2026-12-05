'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Mic, Scale } from 'lucide-react';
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
      {/* Top row: Scales icon + Title/Subtitle on left, Circular Gold Mic on right */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-[clamp(38px,3vw,44px)] w-[clamp(38px,3vw,44px)] shrink-0 items-center justify-center rounded-full border border-gold/40 text-gold" aria-hidden="true">
            <Scale className="h-[55%] w-[55%]" strokeWidth={1.6} />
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
