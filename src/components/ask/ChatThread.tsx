'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { AskI18nStrings } from '@/lib/i18n/ask';
import { LanguageInfo } from '@/lib/languages';
import { IntakeAssessment } from '@/lib/ai/prompts';
import { IntakeSummaryCard } from './IntakeSummaryCard';
import { useT } from '@/lib/i18n/locale';
import { aiApi } from '@/lib/api/ai';
import { buttonClass, fieldBase } from '@/components/primitives/styles';

export interface DisplayMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  intake?: IntakeAssessment | null;
}

interface ChatThreadProps {
  messages: DisplayMessage[];
  isStreaming: boolean;
  streamingContent: string;
  consultationId?: string;
  language: LanguageInfo;
  i18n: AskI18nStrings;
  onSendFollowUp: (text: string) => void;
  onVoiceFollowUpClick: () => void;
}

export function ChatThread({
  messages,
  isStreaming,
  streamingContent,
  consultationId,
  language,
  i18n,
  onSendFollowUp,
  onVoiceFollowUpClick,
}: ChatThreadProps) {
  const t = useT();
  const [inputText, setInputText] = useState('');
  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlsRef = useRef<Set<string>>(new Set());
  const isPlayingRef = useRef(false);
  const prefetchAbortRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll to bottom on new content
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent, isStreaming]);

  const stopPlayback = useCallback(() => {
    isPlayingRef.current = false;
    setIsPlayingAudio(false);
    setPlayingMessageId(null);
    prefetchAbortRef.current?.abort();
    prefetchAbortRef.current = null;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current = null;
    }
    for (const url of audioUrlsRef.current) URL.revokeObjectURL(url);
    audioUrlsRef.current.clear();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }, []);

  // Clean up audio playback on unmount
  useEffect(() => {
    return () => {
      stopPlayback();
    };
  }, [stopPlayback]);



  const handlePlayTTS = async (messageId: string, fullText: string) => {
    const wasPlaying = playingMessageId === messageId && isPlayingAudio;
    stopPlayback();
    if (wasPlaying) return;
    const controller = new AbortController();
    prefetchAbortRef.current = controller;
    setPlayingMessageId(messageId);
    setIsPlayingAudio(true);
    isPlayingRef.current = true;
    const sentences = (fullText.replace(/[#*`_~]/g, '').match(/[^.!?।؟\n]+[.!?।؟\n]*|[^.!?।؟\n]+$/g) ?? [fullText])
      .flatMap((sentence) => sentence.trim().match(/[\s\S]{1,300}(?:\s|$)|[\s\S]{1,300}/g) ?? [])
      .map((sentence) => sentence.trim()).filter(Boolean);
    const fetchAudio = (sentence: string) => aiApi.tts(sentence, language.code, controller.signal).catch(() => null);
    const browserSpeak = (sentence: string) => new Promise<void>((resolve) => {
      if (!('speechSynthesis' in window) || controller.signal.aborted) { resolve(); return; }
      const utterance = new SpeechSynthesisUtterance(sentence);
      utterance.lang = language.code;
      utterance.onend = () => resolve();
      utterance.onerror = () => resolve();
      controller.signal.addEventListener('abort', () => resolve(), { once: true });
      window.speechSynthesis.speak(utterance);
    });
    // Each sentence is fetched once; the next begins fetching while the current sentence plays.
    let pending = sentences.length ? fetchAudio(sentences[0]) : Promise.resolve(null);
    let useBrowser = false;
    for (let index = 0; index < sentences.length && !controller.signal.aborted; index++) {
      const blob = useBrowser ? null : await pending;
      if (controller.signal.aborted) break;
      if (!blob) useBrowser = true;
      if (!useBrowser && index + 1 < sentences.length) pending = fetchAudio(sentences[index + 1]);
      if (useBrowser) { await browserSpeak(sentences[index]); continue; }
      const url = URL.createObjectURL(blob!);
      audioUrlsRef.current.add(url);
      const audio = new Audio(url);
      audioRef.current = audio;
      let failed = false;
      await new Promise<void>((resolve) => {
        audio.onended = () => resolve();
        audio.onerror = () => { failed = true; resolve(); };
        controller.signal.addEventListener('abort', () => resolve(), { once: true });
        audio.play().catch(() => { failed = true; resolve(); });
      });
      URL.revokeObjectURL(url);
      audioUrlsRef.current.delete(url);
      if (failed && !controller.signal.aborted) await browserSpeak(sentences[index]);
    }
    if (prefetchAbortRef.current === controller) stopPlayback();
  };

  const handleInputSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputText.trim() && !isStreaming) {
      onSendFollowUp(inputText.trim());
      setInputText('');
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto flex flex-col flex-1 pb-24">
      {/* Message List */}
      <div className="space-y-6 pt-2">
        {messages.map((msg, index) => (
          <div key={msg.id} className="flex flex-col">
            {msg.role === 'user' ? (
              // Citizen turn
              <div className="self-end max-w-xl bg-raised border border-bronze/30 rounded-panel p-4 text-right shadow-paper md:p-5">
                <span className="mb-1 block text-caption text-bronze-deep">
                  {t('Citizen')}
                </span>
                <p className="text-[15px] md:text-[16px] leading-relaxed text-ink text-left">
                  {msg.content}
                </p>
              </div>
            ) : (
              // Assistant / Intake Officer turn
              <div className="nl-fade-up w-full self-start rounded-panel border border-line bg-raised p-5 text-left shadow-paper md:p-6">
                <div className="flex items-center justify-between border-b border-line-soft pb-3 mb-4">
                  <div className="flex items-center space-x-2.5">
                    {/* Scales of Justice Icon */}
                    <svg
                      className="w-4 h-4 text-bronze-deep"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                    >
                      <path d="M12 3v18M6 8l6-3 6 3M3 14l3-6 3 6M15 14l3-6 3 6" />
                    </svg>
                    <span className="font-display text-lead text-bronze-deep font-medium">
                      {t('NyayLink Intake Officer')}
                    </span>
                  </div>

                  {/* Listen / TTS Button */}
                  <button
                    type="button"
                    onClick={() => handlePlayTTS(msg.id, msg.content)}
                    className={`flex min-h-10 items-center gap-1.5 rounded-control border px-3 text-caption font-medium transition-colors duration-base ${
                      playingMessageId === msg.id && isPlayingAudio
                        ? 'bg-bronze text-on-accent border-bronze'
                        : 'border-bronze/40 text-bronze-deep hover:bg-bronze/10'
                    }`}
                  >
                    {playingMessageId === msg.id && isPlayingAudio ? (
                      <>
                        <span className="w-2 h-2 rounded-full bg-danger animate-ping inline-block" />
                        <span>{i18n.stopAudio}</span>
                      </>
                    ) : (
                      <>
                        <svg
                          className="w-3.5 h-3.5 stroke-current fill-none"
                          viewBox="0 0 24 24"
                          strokeWidth="2"
                        >
                          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                          <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                          <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                        </svg>
                        <span>{i18n.listenReply}</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Message Body */}
                <div className="max-w-none space-y-3 whitespace-pre-wrap text-body text-ink-soft">
                  {msg.content}
                </div>

                {/* Embedded Intake Summary Card if present */}
                {msg.intake && index === messages.length - 1 && !isStreaming && (
                  <IntakeSummaryCard intake={msg.intake} i18n={i18n} consultationId={consultationId} />
                )}
              </div>
            )}
          </div>
        ))}

        {/* Live Streaming Turn */}
        {isStreaming && (
          <div className="nl-fade-up w-full self-start rounded-panel border border-line bg-raised p-5 text-left shadow-paper md:p-6">
            <div className="flex items-center space-x-2 border-b border-line-soft pb-3 mb-4">
              <svg
                className="w-4 h-4 text-bronze-deep nl-spin"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="10" strokeDasharray="32" strokeDashoffset="12" />
              </svg>
              <span className="font-display text-lead text-bronze-deep font-medium">
                {t('NyayLink Intake Officer')}
              </span>
            </div>

            <div className="text-body text-ink-soft whitespace-pre-wrap">
              {streamingContent || (
                <span className="text-muted italic">{t('Reviewing your legal statement…')}</span>
              )}
              <span className="inline-block w-1.5 h-4 ml-1 bg-bronze animate-pulse align-middle" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Floating Bottom Input Bar for Follow-up questions */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper/95 px-4 py-3 shadow-bar backdrop-blur-md">
        <form
          onSubmit={handleInputSubmit}
          className="max-w-3xl mx-auto flex items-center space-x-2"
        >
          {/* Voice button to switch back to recording */}
          <button
            type="button"
            onClick={onVoiceFollowUpClick}
            disabled={isStreaming}
            title={i18n.speakInstead}
            aria-label={i18n.speakInstead}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-bronze/40 text-bronze-deep transition-colors duration-base hover:bg-bronze/10 disabled:opacity-50"
          >
            <svg
              className="w-5 h-5 stroke-current fill-none"
              viewBox="0 0 24 24"
              strokeWidth="1.8"
            >
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
              <line x1="12" y1="19" x2="12" y2="22" />
            </svg>
          </button>

          {/* Text Input */}
          <input
            type="text"
            maxLength={4000}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={isStreaming}
            placeholder={i18n.inputPlaceholder}
            className={`${fieldBase} h-12 flex-1 rounded-full border-field px-5`}
          />

          {/* Send Button */}
          <button
            type="submit"
            disabled={!inputText.trim() || isStreaming}
            aria-label={t('Send')}
            className={buttonClass({ variant: 'primary', size: 'lg', className: 'w-12 shrink-0 rounded-full px-0' })}
          >
            →
          </button>
        </form>
      </div>
    </div>
  );
}
