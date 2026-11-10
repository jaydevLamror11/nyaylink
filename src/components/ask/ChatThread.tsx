'use client';

import React, { useState, useRef, useEffect } from 'react';
import { AskI18nStrings } from '@/lib/i18n/ask';
import { LanguageInfo } from '@/lib/languages';
import { IntakeAssessment } from '@/lib/ai/prompts';
import { IntakeSummaryCard } from './IntakeSummaryCard';
import { useT } from '@/lib/i18n/locale';

export interface DisplayMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  provider?: string;
  intake?: IntakeAssessment | null;
}

interface ChatThreadProps {
  messages: DisplayMessage[];
  isStreaming: boolean;
  streamingContent: string;
  activeProvider?: string;
  language: LanguageInfo;
  i18n: AskI18nStrings;
  onSendFollowUp: (text: string) => void;
  onVoiceFollowUpClick: () => void;
}

export function ChatThread({
  messages,
  isStreaming,
  streamingContent,
  activeProvider,
  language,
  i18n,
  onSendFollowUp,
  onVoiceFollowUpClick,
}: ChatThreadProps) {
  const t = useT();
  const [inputText, setInputText] = useState('');
  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  const [currentSentenceIndex, setCurrentSentenceIndex] = useState<number>(-1);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioQueueRef = useRef<{ sentence: string; audioUrl?: string; blob?: Blob }[]>([]);
  const isPlayingRef = useRef(false);
  const prefetchAbortRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll to bottom on new content
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent, isStreaming]);

  // Clean up audio playback on unmount
  useEffect(() => {
    return () => {
      stopPlayback();
    };
  }, []);

  // Split text into clean sentences for sequential TTS
  const splitIntoSentences = (text: string): string[] => {
    if (!text) return [];
    // Match sentence boundaries (Latin . ! ? or Devanagari । / Urdu ؟)
    const matches = text.match(/[^.!?।\n]+[.!?।\n]+|[^.!?।\n]+$/g);
    if (!matches) return [text];
    return matches.map((s) => s.trim()).filter((s) => s.length > 0);
  };

  const stopPlayback = () => {
    isPlayingRef.current = false;
    setIsPlayingAudio(false);
    setPlayingMessageId(null);
    setCurrentSentenceIndex(-1);

    if (prefetchAbortRef.current) {
      prefetchAbortRef.current.abort();
      prefetchAbortRef.current = null;
    }

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current = null;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  // Browser SpeechSynthesis fallback
  const playViaBrowserSpeech = (sentences: string[], startIndex: number) => {
    if (!('speechSynthesis' in window)) {
      stopPlayback();
      return;
    }

    window.speechSynthesis.cancel();
    let idx = startIndex;

    const playNext = () => {
      if (!isPlayingRef.current || idx >= sentences.length) {
        stopPlayback();
        return;
      }

      setCurrentSentenceIndex(idx);
      const utterance = new SpeechSynthesisUtterance(sentences[idx]);
      utterance.lang = language.code;
      utterance.onend = () => {
        idx++;
        playNext();
      };
      utterance.onerror = () => {
        idx++;
        playNext();
      };
      window.speechSynthesis.speak(utterance);
    };

    playNext();
  };

  // Fetch audio blob for a single sentence
  const fetchSentenceAudio = async (sentence: string, signal?: AbortSignal): Promise<Blob | null> => {
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: sentence,
          language: language.code,
        }),
        signal,
      });

      // 204 No Content means server fallback to client speechSynthesis
      if (res.status === 204 || !res.ok) {
        return null;
      }

      const blob = await res.blob();
      return blob;
    } catch {
      return null;
    }
  };

  const handlePlayTTS = async (messageId: string, fullText: string) => {
    if (playingMessageId === messageId && isPlayingAudio) {
      stopPlayback();
      return;
    }

    stopPlayback();
    setPlayingMessageId(messageId);
    setIsPlayingAudio(true);
    isPlayingRef.current = true;

    // Clean text: strip code blocks, markdown headings, delimiter remnants
    const cleanText = fullText
      .replace(/<<<INTAKE>>>[\s\S]*$/gi, '')
      .replace(/[#*`_~]/g, '')
      .trim();

    const sentences = splitIntoSentences(cleanText);
    if (sentences.length === 0) {
      stopPlayback();
      return;
    }

    // Prefetch controller
    const abortCtrl = new AbortController();
    prefetchAbortRef.current = abortCtrl;

    // Pre-allocate queue
    audioQueueRef.current = sentences.map((s) => ({ sentence: s }));

    // Helper to play sentence at index
    const playSentenceAtIndex = async (index: number) => {
      if (!isPlayingRef.current || index >= sentences.length) {
        stopPlayback();
        return;
      }

      setCurrentSentenceIndex(index);
      const item = audioQueueRef.current[index];

      // Pre-fetch next sentence concurrently
      if (index + 1 < sentences.length && !audioQueueRef.current[index + 1].blob) {
        fetchSentenceAudio(audioQueueRef.current[index + 1].sentence, abortCtrl.signal)
          .then((nextBlob) => {
            if (nextBlob && audioQueueRef.current[index + 1]) {
              audioQueueRef.current[index + 1].blob = nextBlob;
              audioQueueRef.current[index + 1].audioUrl = URL.createObjectURL(nextBlob);
            }
          })
          .catch(() => {});
      }

      // If current item doesn't have blob yet, fetch it now
      let blob = item.blob;
      if (!blob) {
        blob = (await fetchSentenceAudio(item.sentence, abortCtrl.signal)) || undefined;
        if (blob) {
          item.blob = blob;
          item.audioUrl = URL.createObjectURL(blob);
        }
      }

      if (!isPlayingRef.current) return;

      // If server returned 204 or failed, fallback to browser speech synthesis
      if (!blob || !item.audioUrl) {
        playViaBrowserSpeech(sentences, index);
        return;
      }

      const audio = new Audio(item.audioUrl);
      audioRef.current = audio;

      audio.onended = () => {
        if (item.audioUrl) {
          URL.revokeObjectURL(item.audioUrl);
        }
        playSentenceAtIndex(index + 1);
      };

      audio.onerror = () => {
        if (item.audioUrl) {
          URL.revokeObjectURL(item.audioUrl);
        }
        // Fallback to browser synthesis
        playViaBrowserSpeech(sentences, index + 1);
      };

      audio.play().catch(() => {
        playViaBrowserSpeech(sentences, index);
      });
    };

    // Begin playing sentence 0
    playSentenceAtIndex(0);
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
        {messages.map((msg) => (
          <div key={msg.id} className="flex flex-col">
            {msg.role === 'user' ? (
              // Citizen turn
              <div className="self-end max-w-xl bg-[#141A24] border border-[rgba(143,106,42,0.2)] rounded-lg p-4 md:p-5 text-right shadow-md">
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#8F6A2A] block mb-1">
                  {t('Citizen')}
                </span>
                <p className="text-[15px] md:text-[16px] leading-relaxed text-[#1F1A12] text-left">
                  {msg.content}
                </p>
              </div>
            ) : (
              // Assistant / Intake Officer turn
              <div className="self-start w-full bg-[#EFE8DA]/90 border border-[rgba(143,106,42,0.18)] rounded-lg p-5 md:p-6 text-left shadow-lg">
                <div className="flex items-center justify-between border-b border-[rgba(143,106,42,0.1)] pb-3 mb-4">
                  <div className="flex items-center space-x-2.5">
                    {/* Scales of Justice Icon */}
                    <svg
                      className="w-4 h-4 text-[#8F6A2A]"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                    >
                      <path d="M12 3v18M6 8l6-3 6 3M3 14l3-6 3 6M15 14l3-6 3 6" />
                    </svg>
                    <span className="font-serif text-lg text-[#7A5820] font-medium tracking-wide">
                      {t('NyayLink Intake Officer')}
                    </span>
                    {msg.provider && (
                      <span className="text-[10px] font-mono text-[#6A6154]/60 px-1.5 py-0.5 rounded border border-[rgba(143,106,42,0.1)]">
                        {msg.provider}
                      </span>
                    )}
                  </div>

                  {/* Listen / TTS Button */}
                  <button
                    type="button"
                    onClick={() => handlePlayTTS(msg.id, msg.content)}
                    className={`flex items-center space-x-1.5 px-3 py-1 rounded text-xs font-medium border transition-colors ${
                      playingMessageId === msg.id && isPlayingAudio
                        ? 'bg-[#8F6A2A] text-[#FFFDF8] border-[#8F6A2A]'
                        : 'border-[rgba(143,106,42,0.2)] text-[#7A5820] hover:bg-[#8F6A2A]/15'
                    }`}
                  >
                    {playingMessageId === msg.id && isPlayingAudio ? (
                      <>
                        <span className="w-2 h-2 rounded-full bg-red-600 animate-ping inline-block" />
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
                <div className="prose prose-invert max-w-none text-[15px] md:text-[16px] leading-relaxed text-[#1F1A12]/95 space-y-3 whitespace-pre-wrap">
                  {msg.content}
                </div>

                {/* Embedded Intake Summary Card if present */}
                {msg.intake && (
                  <IntakeSummaryCard intake={msg.intake} language={language} i18n={i18n} />
                )}
              </div>
            )}
          </div>
        ))}

        {/* Live Streaming Turn */}
        {isStreaming && (
          <div className="self-start w-full bg-[#EFE8DA]/90 border border-[rgba(143,106,42,0.18)] rounded-lg p-5 md:p-6 text-left shadow-lg">
            <div className="flex items-center space-x-2 border-b border-[rgba(143,106,42,0.1)] pb-3 mb-4">
              <svg
                className="w-4 h-4 text-[#8F6A2A] animate-spin"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="10" strokeDasharray="32" strokeDashoffset="12" />
              </svg>
              <span className="font-serif text-lg text-[#7A5820] font-medium tracking-wide">
                {t('NyayLink Intake Officer')}
              </span>
              {activeProvider && (
                <span className="text-[10px] font-mono text-[#6A6154]/60 px-1.5 py-0.5 rounded border border-[rgba(143,106,42,0.1)]">
                  {activeProvider}
                </span>
              )}
            </div>

            <div className="text-[15px] md:text-[16px] leading-relaxed text-[#1F1A12]/95 whitespace-pre-wrap">
              {streamingContent || (
                <span className="text-[#6A6154] italic">{t('Reviewing your legal statement…')}</span>
              )}
              <span className="inline-block w-1.5 h-4 ml-1 bg-[#8F6A2A] animate-pulse align-middle" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Floating Bottom Input Bar for Follow-up questions */}
      <div className="fixed bottom-0 left-0 right-0 bg-[#FAF6EE]/95 backdrop-blur-md border-t border-[rgba(143,106,42,0.15)] py-3 px-4 z-20">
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
            className="p-3 rounded-full border border-[rgba(143,106,42,0.3)] bg-[#EFE8DA] text-[#7A5820] hover:bg-[#8F6A2A]/20 transition-all focus:outline-none focus:ring-1 focus:ring-[#8F6A2A]"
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
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={isStreaming}
            placeholder={i18n.inputPlaceholder}
            className="flex-1 bg-[#EFE8DA] border border-[rgba(143,106,42,0.22)] rounded-full px-5 py-3 text-sm text-[#1F1A12] placeholder-[#6A6154]/50 focus:outline-none focus:ring-1 focus:ring-[#8F6A2A] focus:border-[#8F6A2A] transition-all"
          />

          {/* Send Button */}
          <button
            type="submit"
            disabled={!inputText.trim() || isStreaming}
            className={`px-5 py-3 rounded-full text-xs font-semibold uppercase tracking-wider transition-all ${
              inputText.trim() && !isStreaming
                ? 'bg-[#8F6A2A] text-[#FFFDF8] hover:bg-[#8F6A2A]'
                : 'bg-[#8F6A2A]/20 text-[#6A6154]/40 cursor-not-allowed border border-[rgba(143,106,42,0.1)]'
            }`}
          >
            →
          </button>
        </form>
      </div>
    </div>
  );
}
