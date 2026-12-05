'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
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
import { aiApi } from '@/lib/api/ai';
import { ApiError } from '@/lib/api/types';
import { Navbar } from '@/components/Navbar';
import { Notice } from '@/components/primitives/Notice';
import { buttonClass } from '@/components/primitives/styles';
import { useLocale, useT } from '@/lib/i18n/locale';
import type { Locale } from '@/lib/i18n/translate';
import { ASK_DRAFT_STORAGE_KEY } from '@/lib/directory/service-search';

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
    aiApi.availability()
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
  const [consultationId, setConsultationId] = useState<string | undefined>(undefined);
  const streamAbort = useRef<AbortController | null>(null);
  const [saveConversation, setSaveConversation] = useState(false);
  const [savingConsent, setSavingConsent] = useState(false);
  const [consentError, setConsentError] = useState('');
  useEffect(() => () => streamAbort.current?.abort(), []);
  const resumeId = searchParams.get('consultation');
  useEffect(() => {
    let id = resumeId;
    try { id ||= sessionStorage.getItem('nyaylink:saved-consultation'); } catch { /* storage disabled */ }
    if (!id) return;
    let cancelled = false;
    aiApi.conversation(id).then((conversation) => {
      if (cancelled) return;
      setConsultationId(conversation.id);
      setSaveConversation(conversation.saved);
      setMessages(conversation.turns.map((turn, index) => ({ ...turn, id: `saved_${index}`, ...(index === conversation.turns.length - 1 && turn.role === 'assistant' ? { intake: conversation.intake } : {}) })));
      setStage('chat');
    }).catch(() => {
      try { sessionStorage.removeItem('nyaylink:saved-consultation'); } catch { /* storage disabled */ }
      if (!cancelled && resumeId) setConsentError('This conversation could not be opened. Please sign in to the account that saved it.');
    });
    return () => { cancelled = true; };
  }, [resumeId]);

  const changeSaveConsent = async (save: boolean) => {
    setSavingConsent(true);
    setConsentError('');
    try {
      if (consultationId) await aiApi.consent(consultationId, save);
      try {
        if (save && consultationId) sessionStorage.setItem('nyaylink:saved-consultation', consultationId);
        else sessionStorage.removeItem('nyaylink:saved-consultation');
      } catch { /* Only an opaque id is kept for refresh recovery, never transcript text. */ }
      setSaveConversation(save);
    } catch {
      setConsentError(language.code === 'hi-IN' ? 'सेव करने की अनुमति बदली नहीं जा सकी। कृपया फिर कोशिश करें।' : 'Could not update saving consent. Please try again.');
    } finally { setSavingConsent(false); }
  };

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

  // Initial routing based on query params or one-time hero draft in sessionStorage
  useEffect(() => {
    if (queryParam) {
      setDraftTranscript(queryParam);
      setStage('review');
    } else if (voiceParam === '1') {
      setStage('record');
    } else {
      try {
        const draft = window.sessionStorage.getItem(ASK_DRAFT_STORAGE_KEY);
        if (draft && draft.trim()) {
          window.sessionStorage.removeItem(ASK_DRAFT_STORAGE_KEY);
          setDraftTranscript(draft.trim());
          setStage('review');
        }
      } catch {
        // Ignore sessionStorage errors in restricted contexts.
      }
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

  // The shared header toggle changes the site language; the question language follows it.
  const previousLocale = useRef(locale);
  useEffect(() => {
    if (previousLocale.current === locale) return;
    previousLocale.current = locale;
    if (language.shortCode !== locale) handleLanguageChange(resolveLanguage(locale));
    // Reacts to the site language only; handleLanguageChange is rebuilt every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale]);

  const handleVoiceTranscriptComplete = (transcript: string) => {
    setDraftTranscript(transcript);
    setStage('review');
  };

  const executeChatRequest = async (text: string) => {
    if (streamAbort.current) return;
    const controller = new AbortController();
    streamAbort.current = controller;
    setIsStreaming(true);
    setStreamingContent('');
    let accumulated = '';
    let parsedIntake: IntakeAssessment | null = null;
    try {
      await aiApi.chat({ message: text, language: language.code, consultationId: consultationId, saveConversation }, {
        meta: (id) => {
          setConsultationId(id);
          try { if (saveConversation) sessionStorage.setItem('nyaylink:saved-consultation', id); } catch { /* storage disabled */ }
        },
        token: (piece) => { accumulated += piece; setStreamingContent(accumulated); },
        intake: (intake) => { parsedIntake = intake; },
      }, controller.signal);
      setMessages((prev) => [...prev, { id: `asst_${Date.now()}`, role: 'assistant', content: accumulated, intake: parsedIntake }]);
    } catch (error) {
      if (!controller.signal.aborted) {
        const content = error instanceof ApiError && error.code === 'rate_limited'
          ? error.message : i18n.overloadedMessage;
        setMessages((prev) => [...prev, { id: `err_${Date.now()}`, role: 'assistant', content: accumulated ? `${accumulated}\n\n${content}` : content }]);
      }
    } finally {
      streamAbort.current = null;
      setIsStreaming(false);
      setStreamingContent('');
    }
  };

  const handleSendQuery = async (queryText: string) => {
    if (streamAbort.current || savingConsent) return;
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
    await executeChatRequest(queryText);
  };

  const handleSendFollowUp = async (text: string) => {
    if (streamAbort.current || savingConsent) return;
    const userTurn: DisplayMessage = {
      id: `usr_${Date.now()}`,
      role: 'user',
      content: text,
    };

    const nextMessages = [...messages, userTurn];
    setMessages(nextMessages);

    await executeChatRequest(text);
  };

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col selection:bg-bronze/30 selection:text-ink">
      <Navbar />

      {/* 1. Emergency Banner */}
      <aside aria-label={t('Emergency helpline notice')}>
        <Notice tone="emergency" bar role="note" className="justify-center text-center text-caption">
          {i18n.emergencyBanner}
        </Notice>
      </aside>

      {/* 3. Main Intake Workspace */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 md:px-8 py-4 md:py-6 flex flex-col">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          {stage === 'record' ? (
            <div className="min-w-0">
              <h1 className="font-display text-h2 font-medium text-ink">{i18n.deskTitle}</h1>
              <p className="mt-0.5 text-small text-muted">{i18n.deskSubtitle}</p>
            </div>
          ) : (
            <span className="font-display text-lead text-ink">{t('Intake Desk')}</span>
          )}
          <LanguageSelector
            currentLanguage={language}
            onSelectLanguage={handleLanguageChange}
          />
        </div>
        {stage !== 'record' && (
          <>
            <p className="mb-2 text-small text-muted" role="note">
              {language.code === 'hi-IN'
                ? 'आपके संदेश और आवाज़ का जवाब देने के लिए AI सेवाएँ (Groq, Sarvam और Chrome में Google की वाक् पहचान) इस्तेमाल होती हैं। जब तक आप बातचीत सेव करने का विकल्प नहीं चुनते, हम उन्हें संग्रहीत नहीं करते।'
                : "Your messages and voice are processed by AI services (Groq, Sarvam, and Google's speech recognition in Chrome) to answer you. We don't store them unless you choose to save the conversation."}
            </p>
            <label className="mb-4 flex min-h-11 items-center gap-3 text-small text-ink-soft">
              <input type="checkbox" checked={saveConversation} disabled={isStreaming || savingConsent}
                onChange={(event) => void changeSaveConsent(event.target.checked)} className="h-5 w-5 accent-bronze" />
              {language.code === 'hi-IN' ? 'इस बातचीत को मेरे मामले में सेव करें (30 दिन)' : 'Save this conversation to my case (30 days)'}
            </label>
          </>
        )}
        {consentError && <Notice tone="warning" className="mb-3">{consentError}</Notice>}
        {availability && !availability.chat && stage !== 'chat' && (
          <Notice tone="info" className="mb-4 sm:items-center">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p>
                {t('AI guidance is not connected in this preview, so questions cannot be answered yet. No legal advice is generated. You can still browse advocates.')}
              </p>
              <Link href="/discover" className={buttonClass({ variant: 'secondary', size: 'sm', className: 'shrink-0' })}>
                {t('Find an advocate')}
              </Link>
            </div>
          </Notice>
        )}

        {stage === 'record' && (
          <div className="flex flex-col items-center text-center pt-1 pb-6">
            <div className="w-full max-w-xl rounded-sheet border border-line bg-raised px-5 py-6 shadow-paper md:px-8">
              <VoiceInput
                language={language}
                i18n={i18n}
                onTranscriptComplete={handleVoiceTranscriptComplete}
                autoStart={voiceParam === '1'}
              />
              <div className="mt-5 flex w-full items-center justify-center border-t border-line-soft pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setDraftTranscript('');
                    setStage('review');
                  }}
                  className={buttonClass({ variant: 'secondary', size: 'md' })}
                >
                  <PenLine className="h-4 w-4" aria-hidden />
                  <span>{i18n.typeInstead}</span>
                </button>
              </div>
            </div>

            <div className="mt-4 w-full max-w-xl text-left">
              <p className="text-caption text-muted" role="note">
                {language.code === 'hi-IN'
                  ? 'आपके संदेश और आवाज़ का जवाब देने के लिए AI सेवाएँ (Groq, Sarvam और Chrome में Google की वाक् पहचान) इस्तेमाल होती हैं। जब तक आप बातचीत सेव करने का विकल्प नहीं चुनते, हम उन्हें संग्रहीत नहीं करते।'
                  : "Your messages and voice are processed by AI services (Groq, Sarvam, and Google's speech recognition in Chrome) to answer you. We don't store them unless you choose to save the conversation."}
              </p>
              <label className="mt-2 flex min-h-11 items-center gap-3 text-small text-ink-soft">
                <input type="checkbox" checked={saveConversation} disabled={isStreaming || savingConsent}
                  onChange={(event) => void changeSaveConsent(event.target.checked)} className="h-5 w-5 accent-bronze" />
                {language.code === 'hi-IN' ? 'इस बातचीत को मेरे मामले में सेव करें (30 दिन)' : 'Save this conversation to my case (30 days)'}
              </label>
            </div>

            <div className="mt-6 w-full max-w-xl text-left">
              <p className="text-caption text-muted">
                {getAskExamples(language.shortCode).heading}
              </p>
              <ul className="mt-3 divide-y divide-line border-y border-line">
                {getAskExamples(language.shortCode).items.map((example) => (
                  <li key={example}>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftTranscript(example);
                        setStage('review');
                      }}
                      className="group flex min-h-12 w-full items-center justify-between gap-4 px-1 py-3 text-left text-small text-ink-soft transition-colors duration-base hover:text-bronze-deep"
                    >
                      <span>{example}</span>
                      <span aria-hidden className="text-bronze-deep transition-transform duration-base group-hover:translate-x-1">&rarr;</span>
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
            consultationId={consultationId}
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
      <footer className="w-full border-t border-line px-4 py-5 text-center">
        <p className="mx-auto max-w-2xl text-caption text-muted">
          {i18n.disclaimerFooter} {language.code === 'hi-IN' ? 'NyayLink किसी अधिवक्ता का समर्थन नहीं करता।' : 'NyayLink does not endorse any advocate.'}
        </p>
      </footer>
    </div>
  );
}

function AskFallbackLabel() {
  const t = useT();
  return (
    <span className="font-serif text-sm tracking-wide text-bronze-deep">
      {t('Opening NyayLink Intake Desk…')}
    </span>
  );
}

export default function AskPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-paper flex items-center justify-center text-bronze-deep">
          <div className="flex flex-col items-center space-y-3">
            <svg
              className="nl-spin h-6 w-6 text-bronze-deep"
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
