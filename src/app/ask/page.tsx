'use client';

import React, { useState, useEffect, Suspense, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { resolveLanguage, LanguageInfo } from '@/lib/languages';
import { getAskStrings, AskI18nStrings } from '@/lib/i18n/ask';
import { LanguageSelector } from '@/components/ask/LanguageSelector';
import { VoiceInput } from '@/components/ask/VoiceInput';
import { TranscriptReview } from '@/components/ask/TranscriptReview';
import { ChatThread, DisplayMessage } from '@/components/ask/ChatThread';
import { IntakeAssessment } from '@/lib/ai/prompts';

type ConsultationStage = 'record' | 'review' | 'chat';

function AskPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const langParam = searchParams.get('lang');
  const voiceParam = searchParams.get('voice');
  const queryParam = searchParams.get('q');

  const [language, setLanguage] = useState<LanguageInfo>(() => resolveLanguage(langParam));
  const [i18n, setI18n] = useState<AskI18nStrings>(() => getAskStrings(language.code));

  // Flow stage
  const [stage, setStage] = useState<ConsultationStage>('record');
  const [draftTranscript, setDraftTranscript] = useState<string>('');
  const [isSending, setIsSending] = useState(false);

  // Chat conversation state
  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [activeProvider, setActiveProvider] = useState<string>('');
  const [latestIntake, setLatestIntake] = useState<IntakeAssessment | null>(null);

  // Update language when URL param changes
  useEffect(() => {
    const resolved = resolveLanguage(langParam);
    setLanguage(resolved);
    setI18n(getAskStrings(resolved.code));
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

    // Update URL param while retaining other params
    const params = new URLSearchParams(searchParams.toString());
    params.set('lang', newLang.shortCode);
    router.replace(`/ask?${params.toString()}`);
  };

  const handleVoiceTranscriptComplete = (transcript: string) => {
    setDraftTranscript(transcript);
    setStage('review');
  };

  const executeChatRequest = async (allTurns: { role: 'user' | 'assistant'; content: string }[]) => {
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
      }))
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
      }))
    );
  };

  return (
    <div className="min-h-screen bg-[#0A0E16] text-[#F3EDE2] flex flex-col selection:bg-[#C9A46A]/30 selection:text-[#F3EDE2]">
      {/* 1. Emergency Banner */}
      <aside
        aria-label="Emergency helpline notice"
        className="w-full bg-[#180A0A] border-b border-rose-900/40 px-4 py-2.5 text-center text-xs text-rose-200/90 tracking-wide font-medium flex items-center justify-center space-x-2"
      >
        <svg
          className="w-4 h-4 text-rose-400 shrink-0"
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
      <header className="w-full border-b border-[rgba(201,164,106,0.15)] bg-[#0A0E16]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 md:px-8 h-20 flex items-center justify-between">
          {/* Logo & Brand */}
          <Link href="/" className="flex items-center space-x-3 group">
            {/* Outline Gold Shield with Scales */}
            <div className="w-9 h-9 rounded-full border border-[#C9A46A] flex items-center justify-center group-hover:bg-[#C9A46A]/10 transition-colors">
              <svg
                className="w-5 h-5 text-[#E9CFA0]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="M12 8v8M9 11l3-2 3 2" />
              </svg>
            </div>
            <div className="flex flex-col">
              <span className="font-serif text-2xl font-medium tracking-tight text-[#E9CFA0]">
                NyayLink
              </span>
              <span className="text-[10px] font-mono tracking-[0.25em] text-[#C9A46A] uppercase -mt-1">
                Intake Desk
              </span>
            </div>
          </Link>

          {/* Language selector & Home link */}
          <div className="flex items-center space-x-4">
            <LanguageSelector
              currentLanguage={language}
              onSelectLanguage={handleLanguageChange}
            />
            <Link
              href="/"
              className="hidden sm:inline-block text-xs font-medium text-[#A39B8C] hover:text-[#E9CFA0] transition-colors py-1.5 px-3 rounded border border-transparent hover:border-[rgba(201,164,106,0.2)]"
            >
              Exit Desk →
            </Link>
          </div>
        </div>
      </header>

      {/* 3. Main Intake Workspace */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 md:px-8 py-8 md:py-12 flex flex-col">
        {stage === 'record' && (
          <div className="flex-1 flex flex-col items-center justify-center text-center my-auto py-12">
            {/* Hero Desk Heading */}
            <div className="max-w-xl mx-auto mb-10">
              <span className="text-xs font-mono tracking-[0.35em] uppercase text-[#C9A46A] block mb-2">
                Confidential Pre-Consultation
              </span>
              <h1 className="font-serif text-3xl md:text-5xl font-medium tracking-tight text-[#F3EDE2] mb-3">
                {i18n.deskTitle}
              </h1>
              <p className="text-sm md:text-base text-[#A39B8C] leading-relaxed">
                {i18n.deskSubtitle}
              </p>
            </div>

            {/* Voice Input Component */}
            <VoiceInput
              language={language}
              i18n={i18n}
              onTranscriptComplete={handleVoiceTranscriptComplete}
              autoStart={voiceParam === '1'}
            />

            {/* Switch to Text Option */}
            <div className="mt-8 pt-6 border-t border-[rgba(201,164,106,0.12)] w-full max-w-xs flex justify-center">
              <button
                type="button"
                onClick={() => {
                  setDraftTranscript('');
                  setStage('review');
                }}
                className="text-xs font-medium text-[#A39B8C] hover:text-[#E9CFA0] transition-colors flex items-center space-x-2 py-1 px-3 rounded hover:bg-[#C9A46A]/10"
              >
                <svg
                  className="w-3.5 h-3.5 stroke-current fill-none"
                  viewBox="0 0 24 24"
                  strokeWidth="2"
                >
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                </svg>
                <span>{i18n.typeInstead}</span>
              </button>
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
      <footer className="w-full border-t border-[rgba(201,164,106,0.1)] py-5 px-4 text-center bg-[#070A10]/60">
        <p className="text-xs text-[#A39B8C]/80 max-w-2xl mx-auto leading-relaxed">
          {i18n.disclaimerFooter}
        </p>
      </footer>
    </div>
  );
}

export default function AskPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0A0E16] flex items-center justify-center text-[#C9A46A]">
          <div className="flex flex-col items-center space-y-3">
            <svg
              className="animate-spin h-6 w-6 text-[#C9A46A]"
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
            <span className="font-serif text-sm tracking-wide text-[#E9CFA0]">
              Opening NyayLink Intake Desk…
            </span>
          </div>
        </div>
      }
    >
      <AskPageContent />
    </Suspense>
  );
}
