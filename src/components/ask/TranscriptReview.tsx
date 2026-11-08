'use client';

import React, { useState, useEffect } from 'react';
import { AskI18nStrings } from '@/lib/i18n/ask';
import { LanguageInfo } from '@/lib/languages';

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
        <h2 className="font-serif text-2xl md:text-3xl font-medium text-[#F3EDE2] tracking-tight">
          {i18n.transcriptHeading}
        </h2>
        <p className="text-sm text-[#A39B8C] mt-1.5 leading-relaxed">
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
            className="w-full rounded-md bg-[#070A10] border border-[rgba(201,164,106,0.22)] p-4 text-[17px] md:text-[18px] leading-relaxed text-[#F3EDE2] placeholder-[#A39B8C]/40 focus:outline-none focus:ring-1 focus:ring-[#C9A46A] focus:border-[#C9A46A] transition-all resize-y min-h-[140px]"
            autoFocus
          />
          <div className="absolute bottom-3 right-3 text-[11px] font-mono text-[#A39B8C]/60 pointer-events-none">
            {text.length}/{MAX_LENGTH}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-1">
          {/* Record again text button */}
          <button
            type="button"
            onClick={onRecordAgain}
            disabled={isSending}
            className="text-xs font-medium text-[#A39B8C] hover:text-[#E9CFA0] transition-colors flex items-center space-x-1.5 py-2 px-1 focus:outline-none focus:underline"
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
            className={`w-full sm:w-auto px-7 py-3 rounded-full text-xs font-semibold tracking-wider uppercase transition-all duration-200 flex items-center justify-center space-x-2 focus:outline-none focus:ring-2 focus:ring-[#C9A46A] ${
              text.trim() && !isSending
                ? 'bg-[#C9A46A] text-[#0A0E16] hover:bg-[#D9B77E] active:scale-95 shadow-[0_0_16px_rgba(201,164,106,0.25)]'
                : 'bg-[#C9A46A]/20 text-[#A39B8C]/40 cursor-not-allowed border border-[rgba(201,164,106,0.1)]'
            }`}
          >
            {isSending ? (
              <>
                <svg
                  className="animate-spin h-3.5 w-3.5 text-current"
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
                <span>Consulting intake officer…</span>
              </>
            ) : (
              <>
                <span>{i18n.sendButton}</span>
                <span className="text-sm">→</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
