'use client';

import React, { useState, useEffect } from 'react';
import { AskI18nStrings } from '@/lib/i18n/ask';
import { LanguageInfo } from '@/lib/languages';
import { useT } from '@/lib/i18n/locale';
import { buttonClass, fieldBase } from '@/components/primitives/styles';

interface TranscriptReviewProps {
  initialText: string;
  language: LanguageInfo;
  i18n: AskI18nStrings;
  onSend: (text: string) => void;
  onRecordAgain: () => void;
  isSending?: boolean;
}

export function TranscriptReview({
  initialText,
  language,
  i18n,
  onSend,
  onRecordAgain,
  isSending = false,
}: TranscriptReviewProps) {
  const t = useT();
  const [text, setText] = useState(initialText);
  const MAX_LENGTH = 4000;

  useEffect(() => {
    setText(initialText);
  }, [initialText]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim() && !isSending) {
      onSend(text.trim());
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Cmd+Enter or Ctrl+Enter submits
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      if (text.trim() && !isSending) {
        onSend(text.trim());
      }
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col">
      <div className="mb-4 text-left">
        <h2 className="font-display text-h2 font-medium text-ink">
          {i18n.transcriptHeading}
        </h2>
        <p className="mt-2 text-small text-muted">
          {i18n.transcriptHelper}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col space-y-4">
        <div className="relative">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, MAX_LENGTH))}
            onKeyDown={handleKeyDown}
            rows={5}
            dir={language.dir}
            placeholder={i18n.inputPlaceholder}
            className={`${fieldBase} border-field min-h-[160px] resize-y p-4 pb-9 text-lead`}
            autoFocus
          />
          <div className="absolute bottom-3 right-3 text-caption font-mono text-muted pointer-events-none">
            {text.length}/{MAX_LENGTH}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-1">
          {/* Record again text button */}
          <button
            type="button"
            onClick={onRecordAgain}
            disabled={isSending}
            className={buttonClass({ variant: 'quiet', size: 'md', className: 'gap-1.5' })}
          >
            <svg
              className="w-3.5 h-3.5 stroke-current fill-none"
              viewBox="0 0 24 24"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M1 4v6h6" />
              <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
            </svg>
            <span>{i18n.recordAgainButton}</span>
          </button>

          {/* Send consultation button */}
          <button
            type="submit"
            disabled={!text.trim() || isSending}
            className={`w-full sm:w-auto px-7 py-3 rounded-full text-xs font-semibold tracking-wider uppercase transition-all duration-200 flex items-center justify-center space-x-2 ${
              text.trim() && !isSending
                ? 'bg-bronze text-on-accent hover:bg-bronze active:scale-95 shadow-[0_0_16px_rgba(143,106,42,0.25)]'
                : 'bg-bronze/20 text-muted cursor-not-allowed border border-bronze/10'
            }`}
          >
            {isSending ? (
              <>
                <svg
                  className="nl-spin h-4 w-4 text-current"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                <span>{t('Consulting intake officer…')}</span>
              </>
            ) : (
              <>
                <span>{i18n.sendButton}</span>
                <span aria-hidden>→</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
