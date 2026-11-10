'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Mic } from 'lucide-react';
import { useT } from '@/lib/i18n/locale';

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

export const AICard: React.FC = () => {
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
      className="pointer-events-auto w-full h-full rounded-[22px] p-[clamp(20px,1.8vw,26px)] flex flex-col justify-between transition-transform duration-300 hover:scale-[1.01]"
      style={{
        background: 'rgba(9, 11, 15, 0.7)',
        backdropFilter: 'blur(14px) saturate(1.1)',
        WebkitBackdropFilter: 'blur(14px) saturate(1.1)',
        border: '1px solid rgba(201, 164, 106, 0.35)',
        boxShadow:
          '0 20px 40px rgba(0, 0, 0, 0.5), 0 0 25px rgba(201, 164, 106, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
      }}
    >
      {/* Top row: Sparkle icon + Title/Subtitle on left, Circular Gold Mic on right */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-[clamp(26px,2.2vw,30px)] h-[clamp(26px,2.2vw,30px)] shrink-0 flex items-center justify-center text-[#C9A46A]" aria-hidden="true">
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
              className="text-[clamp(18px,1.6vw,21px)] font-medium text-[#F3EDE2] tracking-[-0.01em] leading-tight"
            >
              {t('Ask NyayLink AI')}
            </h3>
            <p
              data-nl="card-sub"
              className="text-[clamp(13px,1.15vw,14px)] text-[#F3EDE2]/80 font-normal leading-normal mt-0.5"
            >
              {t('Get instant legal guidance in your language.')}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleVoiceClick}
          className="w-[clamp(48px,4vw,56px)] h-[clamp(48px,4vw,56px)] shrink-0 rounded-full flex items-center justify-center transition-transform duration-200 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F1D7A1]"
          style={{
            background: 'radial-gradient(circle at 40% 40%, #F1D7A1 0%, #C9A46A 100%)',
            boxShadow: '0 0 20px rgba(201, 164, 106, 0.4)',
          }}
          aria-label={t('Voice Legal Guidance')}
          title={t('Speak to NyayLink AI')}
        >
          <Mic className="w-6 h-6 text-[#141210]" strokeWidth={2.4} aria-hidden="true" />
        </button>
      </div>

      {/* Bottom row: Four language chips */}
      <div className="grid grid-cols-4 gap-2.5">
        {CHIPS.map((chip) => (
          <button
            key={chip.code}
            type="button"
            onClick={() => handleLanguageSelect(chip.code)}
            className="h-[clamp(36px,3vw,40px)] px-2 rounded-full flex items-center justify-center gap-1.5 text-[clamp(13px,1.1vw,14.5px)] text-[#F3EDE2] font-normal transition-all duration-200 hover:bg-white/10 hover:border-[#C9A46A]/50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9A46A]"
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.12)',
            }}
          >
            <span>{chip.name}</span>
            <span className="text-[#E9CFA0] text-[13px] font-medium leading-none select-none">
              &rarr;
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
