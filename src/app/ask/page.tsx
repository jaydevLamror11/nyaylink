'use client';

import React, { useState, useEffect, Suspense, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { PenLine } from 'lucide-react';
import {
  resolveLanguage,
  LanguageInfo,
  SUPPORTED_LANGUAGES,
} from '@/lib/languages';
import { getAskExamples } from '@/lib/i18n/ask-examples';
import { getAskStrings, AskI18nStrings } from '@/lib/i18n/ask';
import { LanguageSelector } from '@/components/ask/LanguageSelector';
import { VoiceInput } from '@/components/ask/VoiceInput';
import { TranscriptReview } from '@/components/ask/TranscriptReview';
import { ChatThread, DisplayMessage } from '@/components/ask/ChatThread';
import { IntakeAssessment } from '@/lib/ai/prompts';
import { LanguageToggle } from '@/components/LanguageToggle';
import { useLocale, useT } from '@/lib/i18n/locale';
import type { Locale } from '@/lib/i18n/translate';

type ConsultationStage = 'record' | 'review' | 'chat';

function AskPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const t = useT();
  const { locale, setLocale } = useLocale();

  const langParam = searchParams.get('lang');
  const voiceParam = searchParams.get('voice');
  const queryParam = searchParams.get('q');

  // The question language follows the site language (Hindi or English) unless the visitor picked another one
  // here or their browser prefers a different supported language.
  const [language, setLanguage] = useState<LanguageInfo>(() =>
    resolveLanguage(langParam ?? locale),
  );
  const [i18n, setI18n] = useState<AskI18nStrings>(() =>
    getAskStrings(language.code),
  );
  const [availability, setAvailability] = useState<{
    chat: boolean;
    voice: boolean;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/chat/availability')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => !cancelled && data && setAvailability(data))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  // Flow stage
  const [stage, setStage] = useState<ConsultationStage>('record');
  const [draftTranscript, setDraftTranscript] = useState<string>('');
  const [isSending, setIsSending] = useState(false);

  // Chat conversation state
  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [activeProvider, setActiveProvider] = useState<string>('');
  const [latestIntake, setLatestIntake] = useState<IntakeAssessment | null>(
    null,
  );

  // Update language when URL param changes
  useEffect(() => {
    let resolved = resolveLanguage(langParam ?? locale);
    if (!langParam) {
      const browser = (navigator.language || '').toLowerCase().split('-')[0];
      const match = SUPPORTED_LANGUAGES.find(
        (l) => l.shortCode.toLowerCase() === browser,
      );
      if (match && browser !== 'hi' && browser !== 'en') resolved = match;
    }
    setLanguage(resolved);
    setI18n(getAskStrings(resolved.code));
    // A shared link with ?lang=hi or ?lang=en also sets the site language.
    if (langParam && (resolved.shortCode === 'hi' || resolved.shortCode === 'en') && resolved.shortCode !== locale) {
      setLocale(resolved.shortCode as Locale);
    }
    // Only re-run when the URL changes; the site language is read once here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [langParam]);

  // Initial routing based on query params
  useEffect(() => {
    if (queryParam) {
      setDraftTranscript(queryParam);
      setStage('review');
    } else if (voiceParam === '1') {
      setStage('record');
    }
  }, [queryParam, voiceParam]);

  const handleLanguageChange = (newLang: LanguageInfo) => {
    setLanguage(newLang);
    setI18n(getAskStrings(newLang.code));
    // Choosing Hindi or English here switches the whole site too; other languages only change the conversation.
    if ((newLang.shortCode === 'hi' || newLang.shortCode === 'en') && newLang.shortCode !== locale) {
      setLocale(newLang.shortCode as Locale);
    }

    // Update URL param while retaining other params
    const params = new URLSearchParams(searchParams.toString());
    params.set('lang', newLang.shortCode);
    router.replace(`/ask?${params.toString()}`);
  };

  const handleVoiceTranscriptComplete = (transcript: string) => {
    setDraftTranscript(transcript);
    setStage('review');
  };

  const executeChatRequest = async (
    allTurns: { role: 'user' | 'assistant'; content: string }[],
  ) => {
    setIsStreaming(true);
    setStreamingContent('');
    setActiveProvider('');

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: allTurns,
          language: language.code,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        const errMsg = errorData.error || i18n.overloadedMessage;
        setMessages((prev) => [
          ...prev,
          {
            id: `err_${Date.now()}`,
            role: 'assistant',
            content: errMsg,
          },
        ]);
        setIsStreaming(false);
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) {
        setIsStreaming(false);
        return;
      }

      const decoder = new TextDecoder();
      let accumulated = '';
      let parsedIntake: IntakeAssessment | null = null;
      let usedProvider = res.headers.get('X-Provider-Used') || '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunkText = decoder.decode(value, { stream: true });
        const lines = chunkText.split('\n');

        let currentEvent = 'message';
        for (const line of lines) {
          if (line.startsWith('event:')) {
            currentEvent = line.replace('event:', '').trim();
          } else if (line.startsWith('data:')) {
            const dataStr = line.replace('data:', '').trim();
            if (!dataStr) continue;

            if (currentEvent === 'intake') {
              try {
                parsedIntake = JSON.parse(dataStr);
                setLatestIntake(parsedIntake);
              } catch (e) {
                console.warn('Failed to parse SSE intake event:', e);
              }
            } else if (currentEvent === 'done') {
              try {
                const doneObj = JSON.parse(dataStr);
                if (doneObj.provider) usedProvider = doneObj.provider;
              } catch {
                // ignore
              }
            } else {
              try {
                const parsed = JSON.parse(dataStr);
                if (parsed.text) {
                  accumulated += parsed.text;
                  setStreamingContent(accumulated);
                }
              } catch {
                // ignore
              }
            }
          }
        }
      }

      // Add finished assistant message
      setMessages((prev) => [
        ...prev,
        {
          id: `asst_${Date.now()}`,
          role: 'assistant',
          content: accumulated,
          provider: usedProvider || activeProvider,
          intake: parsedIntake,
        },
      ]);
    } catch (err) {
      console.error('Chat stream error:', err);
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          content: i18n.overloadedMessage,
        },
      ]);
    } finally {
      setIsStreaming(false);
      setStreamingContent('');
    }
  };

  const handleSendQuery = async (queryText: string) => {
    setIsSending(true);

    const userTurn: DisplayMessage = {
      id: `usr_${Date.now()}`,
      role: 'user',
      content: queryText,
    };

    const nextMessages = [...messages, userTurn];
    setMessages(nextMessages);
    setStage('chat');
    setIsSending(false);

    // Call chat API
    await executeChatRequest(
      nextMessages.map((m) => ({
        role: m.role,
        content: m.content,
      })),
    );
  };

  const handleSendFollowUp = async (text: string) => {
    const userTurn: DisplayMessage = {
      id: `usr_${Date.now()}`,
      role: 'user',
      content: text,
    };

    const nextMessages = [...messages, userTurn];
    setMessages(nextMessages);

    await executeChatRequest(
      nextMessages.map((m) => ({
        role: m.role,
        content: m.content,
      })),
    );
  };

  return (
    <div className="min-h-screen bg-[#FAF6EE] text-[#1F1A12] flex flex-col selection:bg-[#8F6A2A]/30 selection:text-[#1F1A12]">
      {/* 1. Emergency Banner */}
      <aside
        aria-label={t('Emergency helpline notice')}
        className="w-full bg-[#FBEAE4] border-b border-rose-300/70 px-4 py-2.5 text-center text-xs text-rose-900 tracking-wide font-medium flex items-center justify-center space-x-2"
      >
        <svg
          className="w-4 h-4 text-rose-700 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
          <line x1="12" y1="9" x2="12" y2="13" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
        <span>{i18n.emergencyBanner}</span>
      </aside>

      {/* 2. Top Navigation Bar */}
      <header className="w-full border-b border-[rgba(143,106,42,0.15)] bg-[#FAF6EE]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 md:px-8 h-20 flex items-center justify-between">
          {/* Logo & Brand */}
          <Link href="/" className="flex items-center gap-3 group">
            <Image src="/logo-dark.svg" alt="" width={30} height={34} priority style={{ width: 30, height: "auto" }} />
            <div className="flex flex-col">
              <span className="font-playfair text-2xl font-medium leading-none tracking-tight text-[#7A5820]">
                NyayLink
              </span>
              <span className="mt-1 text-[10px] font-medium uppercase leading-none tracking-[0.28em] text-[#8F6A2A]">
                {t('Intake Desk')}
              </span>
            </div>
          </Link>

          {/* Language selector & Home link */}
          <div className="flex items-center space-x-2 sm:space-x-4">
            <LanguageSelector
              currentLanguage={language}
              onSelectLanguage={handleLanguageChange}
            />
            <LanguageToggle
              onChange={(next) => handleLanguageChange(resolveLanguage(next))}
            />
            <Link
              href="/discover"
              className="hidden sm:inline-block text-[13px] text-[#6A6154] hover:text-[#7A5820] transition-colors py-1.5 px-3"
            >
              {t('Find an advocate')}
            </Link>
            <Link
              href="/"
              className="hidden md:inline-block text-[13px] text-[#6A6154] hover:text-[#7A5820] transition-colors py-1.5 px-3"
            >
              {t('Home')}
            </Link>
          </div>
        </div>
      </header>

      {/* 3. Main Intake Workspace */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 md:px-8 py-8 md:py-12 flex flex-col">
        {availability && !availability.chat && stage !== 'chat' && (
          <div
            role="status"
            className="mb-6 flex flex-col gap-3 rounded-xl border border-[rgba(143,106,42,0.3)] bg-[rgba(143,106,42,0.05)] p-4 text-left sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="text-[13.5px] leading-relaxed text-[#7A5820]">
              {t('AI guidance is not connected in this preview, so questions cannot be answered yet. No legal advice is generated. You can still browse advocates.')}
            </p>
            <Link
              href="/discover"
              className="shrink-0 rounded-full border border-[#8F6A2A] px-4 py-2 text-center text-[13px] text-[#7A5820] transition-colors hover:bg-[#8F6A2A] hover:text-[#FFFDF8]"
            >
              {t('Find an advocate')}
            </Link>
          </div>
        )}

        {stage === 'record' && (
          <div className="flex-1 flex flex-col items-center justify-center text-center my-auto py-6 md:py-10">
            <div className="max-w-xl mx-auto mb-8">
              <span className="text-xs font-medium tracking-[0.3em] uppercase text-[#8F6A2A] block mb-3">
                {t('Confidential Pre-Consultation')}
              </span>
              <h1 className="font-playfair text-3xl md:text-5xl font-medium tracking-tight text-[#1F1A12] mb-4 leading-[1.15]">
                {i18n.deskTitle}
              </h1>
              <p className="text-sm md:text-base text-[#6A6154] leading-relaxed">
                {i18n.deskSubtitle}
              </p>
            </div>

            <div className="w-full max-w-xl rounded-2xl border border-[rgba(31,26,18,0.12)] bg-[#FFFFFF] px-6 py-9 md:px-10">
              <VoiceInput
                language={language}
                i18n={i18n}
                onTranscriptComplete={handleVoiceTranscriptComplete}
                autoStart={voiceParam === '1'}
              />
              <div className="mt-7 flex w-full items-center justify-center border-t border-[rgba(31,26,18,0.1)] pt-5">
                <button
                  type="button"
                  onClick={() => {
                    setDraftTranscript('');
                    setStage('review');
                  }}
                  className="flex items-center gap-2 rounded-lg px-4 py-2.5 text-[14px] text-[#7A5820] transition-colors hover:bg-[#8F6A2A]/10"
                >
                  <PenLine className="h-4 w-4" aria-hidden />
                  <span>{i18n.typeInstead}</span>
                </button>
              </div>
            </div>

            <div className="mt-10 w-full max-w-xl text-left">
              <p className="text-[13px] text-[#6A6154]">
                {getAskExamples(language.shortCode).heading}
              </p>
              <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {getAskExamples(language.shortCode).items.map((example) => (
                  <li key={example}>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftTranscript(example);
                        setStage('review');
                      }}
                      className="h-full w-full rounded-lg border border-[rgba(31,26,18,0.12)] px-4 py-3 text-left text-[14px] leading-snug text-[#1F1A12]/90 transition-colors hover:border-[#8F6A2A] hover:text-[#1F1A12]"
                    >
                      {example}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {stage === 'review' && (
          <div className="flex-1 flex flex-col justify-center my-auto py-6">
            <TranscriptReview
              initialText={draftTranscript}
              language={language}
              i18n={i18n}
              onSend={handleSendQuery}
              onRecordAgain={() => {
                setDraftTranscript('');
                setStage('record');
              }}
              isSending={isSending}
            />
          </div>
        )}

        {stage === 'chat' && (
          <ChatThread
            messages={messages}
            isStreaming={isStreaming}
            streamingContent={streamingContent}
            activeProvider={activeProvider}
            language={language}
            i18n={i18n}
            onSendFollowUp={handleSendFollowUp}
            onVoiceFollowUpClick={() => {
              setDraftTranscript('');
              setStage('record');
            }}
          />
        )}
      </main>

      {/* 4. Dignified Footer Disclaimer */}
      <footer className="w-full border-t border-[rgba(143,106,42,0.1)] py-5 px-4 text-center bg-[#EFE8DA]/60">
        <p className="text-xs text-[#6A6154]/80 max-w-2xl mx-auto leading-relaxed">
          {i18n.disclaimerFooter}
        </p>
      </footer>
    </div>
  );
}

function AskFallbackLabel() {
  const t = useT();
  return (
    <span className="font-serif text-sm tracking-wide text-[#7A5820]">
      {t('Opening NyayLink Intake Desk…')}
    </span>
  );
}

export default function AskPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF6EE] flex items-center justify-center text-[#8F6A2A]">
          <div className="flex flex-col items-center space-y-3">
            <svg
              className="animate-spin h-6 w-6 text-[#8F6A2A]"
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
            <AskFallbackLabel />
          </div>
        </div>
      }
    >
      <AskPageContent />
    </Suspense>
  );
}
