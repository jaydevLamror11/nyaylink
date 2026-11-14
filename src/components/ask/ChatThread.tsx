'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { AskI18nStrings } from '@/lib/i18n/ask';
import { LanguageInfo } from '@/lib/languages';
import { IntakeAssessment } from '@/lib/ai/prompts';
import { IntakeSummaryCard } from './IntakeSummaryCard';
import { useT } from '@/lib/i18n/locale';
import { aiApi } from '@/lib/api/ai';
import { BrandIcon } from '@/components/BrandLogo';
import { Mic, ArrowRight, FileText } from 'lucide-react';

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
  onReviewTranscript?: () => void;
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
  onReviewTranscript,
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
    <div className="w-full flex flex-col flex-1 pb-32">
      {/* Top Illustrative Tag if starting conversation */}
      <div className="mb-4">
        <span className="inline-block rounded-md bg-sunk/80 px-2.5 py-1 text-caption text-ink-soft">
          {t('Illustrative conversation')}
        </span>
      </div>

      {/* Message List */}
      <div className="space-y-6">
        {messages.map((msg, index) => (
          <div key={msg.id} className="flex flex-col">
            {msg.role === 'user' ? (
              // Citizen turn: Pale sage bubble matching Mockup 2
              <div className="self-end max-w-lg bg-sage/90 border border-forest/10 rounded-[18px] px-5 py-3.5 text-right shadow-xs">
                <p className="text-[15px] leading-relaxed text-ink text-left font-normal">
                  {msg.content}
                </p>
              </div>
            ) : (
              // Assistant / NyayLink turn matching Mockup 2
              <div className="nl-fade-up w-full self-start rounded-panel text-left space-y-3">
                <div className="flex items-start gap-3">
                  {/* Brass Interlocking Loop Icon */}
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sunk/60">
                    <BrandIcon className="h-4 w-4" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="font-display text-forest text-h3 font-medium">
                        {t("Let's understand the situation.")}
                      </h3>

                      {/* Listen / TTS Button */}
                      <button
                        type="button"
                        onClick={() => handlePlayTTS(msg.id, msg.content)}
                        className={`flex min-h-8 items-center gap-1.5 rounded-full border px-2.5 text-caption font-medium transition-colors ${
                          playingMessageId === msg.id && isPlayingAudio
                            ? 'bg-forest text-white border-forest'
                            : 'border-line text-muted hover:text-forest hover:border-forest/40'
                        }`}
                      >
                        {playingMessageId === msg.id && isPlayingAudio ? (
                          <>
                            <span className="w-2 h-2 rounded-full bg-danger animate-ping inline-block" />
                            <span>{i18n.stopAudio}</span>
                          </>
                        ) : (
                          <span>{i18n.listenReply}</span>
                        )}
                      </button>
                    </div>

                    {/* Message Body */}
                    <div className="mt-2 text-body text-ink-soft whitespace-pre-wrap leading-relaxed">
                      {msg.content}
                    </div>
                  </div>
                </div>

                {/* Embedded Intake Summary Card if present */}
                {msg.intake && index === messages.length - 1 && !isStreaming && (
                  <div className="mt-4 pl-10">
                    <IntakeSummaryCard intake={msg.intake} i18n={i18n} consultationId={consultationId} />
                  </div>
                )}
              </div>
            )}
          </div>
        ))}

        {/* Live Streaming Turn */}
        {isStreaming && (
          <div className="nl-fade-up w-full self-start rounded-panel text-left pl-10 space-y-2">
            <div className="flex items-center gap-2 text-small font-medium text-forest">
              <svg
                className="nl-spin h-4 w-4 text-forest"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="10" strokeDasharray="32" strokeDashoffset="12" />
              </svg>
              <span>{t('Thinking and preparing guidance…')}</span>
            </div>
            <div className="text-body text-ink-soft whitespace-pre-wrap">
              {streamingContent || (
                <span className="text-muted italic">{t('Reviewing your legal statement…')}</span>
              )}
              <span className="inline-block w-1.5 h-4 ml-1 bg-forest animate-pulse align-middle" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Review Transcript Button */}
      {messages.length > 0 && onReviewTranscript && (
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={onReviewTranscript}
            className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-small font-medium text-white hover:bg-forest-deep transition-colors shadow-xs"
          >
            <FileText className="h-4 w-4" />
            <span>{t('Review transcript')}</span>
          </button>
        </div>
      )}

      {/* Floating Bottom Input Bar Matching Mockup 2 */}
      <div className="fixed inset-x-0 bottom-4 z-30 px-4 pointer-events-none">
        <div className="mx-auto max-w-2xl pointer-events-auto">
          <form
            onSubmit={handleInputSubmit}
            className="rounded-[22px] border border-line bg-raised/98 p-3 shadow-lift backdrop-blur-md transition-all focus-within:border-forest/60"
          >
            {/* Top controls row: Mic, Waveform, Lang, Divider, Send */}
            <div className="flex items-center justify-between gap-3">
              {/* Mic Button */}
              <button
                type="button"
                onClick={onVoiceFollowUpClick}
                disabled={isStreaming}
                title={i18n.speakInstead}
                aria-label={i18n.speakInstead}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-forest text-white transition-all hover:bg-forest-deep active:scale-95 disabled:opacity-50 shadow-xs"
              >
                <Mic className="h-5 w-5" />
              </button>

              {/* Decorative Audio Waveform Bars in Brass Tone */}
              <div
                className="flex-1 flex items-center justify-center gap-1 h-6 px-2 overflow-hidden"
                aria-hidden="true"
              >
                {[6, 12, 18, 14, 22, 16, 10, 18, 24, 15, 8, 14, 20, 12, 7, 16, 22, 11, 6].map((h, i) => (
                  <span
                    key={i}
                    className="w-[2px] rounded-full bg-brass/60"
                    style={{ height: `${h}px` }}
                  />
                ))}
              </div>

              {/* Language Tag */}
              <span className="rounded-full bg-sunk/80 px-2.5 py-1 text-caption font-medium text-ink">
                {language.shortCode === 'hi' ? 'हिन्दी' : 'English'}
              </span>

              {/* Divider */}
              <span className="h-5 w-px bg-line-strong" aria-hidden />

              {/* Circular Forest Send Button */}
              <button
                type="submit"
                disabled={!inputText.trim() || isStreaming}
                aria-label={t('Send')}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-forest text-white transition-all hover:bg-forest-deep active:scale-95 disabled:opacity-40 shadow-xs"
              >
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>

            {/* Input field */}
            <div className="mt-2 px-1">
              <input
                type="text"
                maxLength={4000}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                disabled={isStreaming}
                placeholder={t('Speak or type your question…')}
                className="w-full bg-transparent px-2 py-1 text-small text-ink placeholder:text-muted focus:outline-none"
              />
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
