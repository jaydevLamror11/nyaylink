'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Mic, MessageCircle } from 'lucide-react';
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
      className="pointer-events-auto flex h-full w-full flex-col justify-between rounded-sheet border border-line bg-raised p-[clamp(20px,1.8vw,26px)] shadow-paper"
    >
      {/* Accessible inquiry control and the existing language shortcuts. */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <MessageCircle className="h-7 w-7 shrink-0 text-bronze" aria-hidden="true" />

          <div className="flex flex-col">
            <h3
              data-nl="card-title"
              className="text-[clamp(18px,1.6vw,21px)] font-medium text-ink tracking-[-0.01em] leading-tight"
            >
              {t('Ask NyayLink AI')}
            </h3>
            <p
              data-nl="card-sub"
              className="text-[clamp(13px,1.15vw,14px)] text-ink/80 font-normal leading-normal mt-0.5"
            >
              {t('Get instant legal guidance in your language.')}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleVoiceClick}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-forest text-on-accent transition-colors hover:bg-forest-hover"
          aria-label={t('Voice Legal Guidance')}
          title={t('Speak to NyayLink AI')}
        >
          <Mic className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>

      {/* Bottom row: Four language chips */}
      <div className="grid grid-cols-4 gap-2.5">
        {CHIPS.map((chip) => (
          <button
            key={chip.code}
            type="button"
            onClick={() => handleLanguageSelect(chip.code)}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-field px-2 text-caption text-forest transition-colors hover:bg-sage"
          >
            <span>{chip.name}</span>
            <span className="text-bronze text-[13px] font-medium leading-none select-none">
              &rarr;
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
