'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  MessageSquare,
  Search,
  Folder,
  FileText,
  HelpCircle,
  Settings,
  ChevronLeft,
  ChevronDown,
  PenLine,
  Check,
} from 'lucide-react';
import {
  resolveLanguage,
  LanguageInfo,
  SUPPORTED_LANGUAGES,
} from '@/lib/languages';
import { getAskExamples } from '@/lib/i18n/ask-examples';
import { getAskStrings, AskI18nStrings } from '@/lib/i18n/ask';
import { VoiceInput } from '@/components/ask/VoiceInput';
import { TranscriptReview } from '@/components/ask/TranscriptReview';
import { ChatThread, DisplayMessage } from '@/components/ask/ChatThread';
import { IntakeAssessment } from '@/lib/ai/prompts';
import { aiApi } from '@/lib/api/ai';
import { ApiError } from '@/lib/api/types';
import { Notice } from '@/components/primitives/Notice';
import { buttonClass } from '@/components/primitives/styles';
import { useLocale, useT } from '@/lib/i18n/locale';
import type { Locale } from '@/lib/i18n/translate';
import { BrandLogo } from '@/components/BrandLogo';
import { PixelArtwork } from '@/components/decorative/PixelArtwork';
import { CourtTabs } from '@/components/decorative/CourtTabs';
import { useSession } from '@/lib/auth/use-session';

type ConsultationStage = 'record' | 'review' | 'chat';

function AskPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const t = useT();
  const { locale, setLocale } = useLocale();
  const session = useSession();

  const langParam = searchParams.get('lang');
  const voiceParam = searchParams.get('voice');
  const queryParam = searchParams.get('q');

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

  // Checkbox steps in the right sidebar (Matching Mockup 2)
  const [checkedSteps, setCheckedSteps] = useState<{ [key: string]: boolean }>({
    transcript: false,
    agreement: false,
    advocates: false,
  });

  const toggleStep = (key: string) => {
    setCheckedSteps((prev) => ({ ...prev, [key]: !prev[key] }));
  };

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
    if (langParam && (resolved.shortCode === 'hi' || resolved.shortCode === 'en') && resolved.shortCode !== locale) {
      setLocale(resolved.shortCode as Locale);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [langParam]);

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
    if ((newLang.shortCode === 'hi' || newLang.shortCode === 'en') && newLang.shortCode !== locale) {
      setLocale(newLang.shortCode as Locale);
    }

    const params = new URLSearchParams(searchParams.toString());
    params.set('lang', newLang.shortCode);
    router.replace(`/ask?${params.toString()}`);
  };

  const previousLocale = useRef(locale);
  useEffect(() => {
    if (previousLocale.current === locale) return;
    previousLocale.current = locale;
    if (language.shortCode !== locale) handleLanguageChange(resolveLanguage(locale));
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

  const userInitials = session?.name
    ? session.name
        .split(' ')
        .slice(0, 2)
        .map((n) => n[0])
        .join('')
        .toUpperCase()
    : 'AR';

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col xl:flex-row">
      {/* =========================================================================
          LEFT SIDEBAR NAVIGATION (Matching Mockup 2)
          ========================================================================= */}
      <aside className="w-full xl:w-[230px] shrink-0 border-b xl:border-b-0 xl:border-r border-line bg-paper flex flex-col justify-between p-5 xl:py-7 xl:px-5">
        <div>
          {/* Logo */}
          <div className="mb-8">
            <BrandLogo size="md" />
          </div>

          {/* Navigation Links */}
          <nav aria-label={t('Workspace navigation')} className="space-y-1.5">
            <Link
              href="/ask"
              className="flex items-center gap-3 rounded-control bg-sage px-3.5 py-2.5 text-small font-medium text-forest transition-colors"
            >
              <MessageSquare className="h-4 w-4" />
              <span>{t('Ask NyayLink')}</span>
            </Link>

            <Link
              href="/discover"
              className="flex items-center gap-3 rounded-control px-3.5 py-2.5 text-small text-ink-soft hover:bg-sunk hover:text-forest transition-colors"
            >
              <Search className="h-4 w-4 text-muted" />
              <span>{t('Find an advocate')}</span>
            </Link>

            <Link
              href="/my-cases"
              className="flex items-center gap-3 rounded-control px-3.5 py-2.5 text-small text-ink-soft hover:bg-sunk hover:text-forest transition-colors"
            >
              <Folder className="h-4 w-4 text-muted" />
              <span>{t('My cases')}</span>
            </Link>

            <Link
              href="/account/documents"
              className="flex items-center gap-3 rounded-control px-3.5 py-2.5 text-small text-ink-soft hover:bg-sunk hover:text-forest transition-colors"
            >
              <FileText className="h-4 w-4 text-muted" />
              <span>{t('Documents')}</span>
            </Link>
          </nav>
        </div>

        {/* Bottom items: Help, Settings */}
        <div className="hidden xl:flex flex-col space-y-1.5 border-t border-line pt-5">
          <Link
            href="/#about"
            className="flex items-center gap-3 rounded-control px-3.5 py-2 text-small text-muted hover:text-forest transition-colors"
          >
            <HelpCircle className="h-4 w-4" />
            <span>{t('Help')}</span>
          </Link>

          <Link
            href="/account"
            className="flex items-center gap-3 rounded-control px-3.5 py-2 text-small text-muted hover:text-forest transition-colors"
          >
            <Settings className="h-4 w-4" />
            <span>{t('Settings')}</span>
          </Link>
        </div>
      </aside>

      {/* =========================================================================
          CENTER & RIGHT WORKSPACE
          ========================================================================= */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar matching Mockup 2 */}
        <header className="h-[68px] border-b border-line bg-paper/95 px-5 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (stage === 'chat') setStage('record');
                else router.push('/');
              }}
              className="inline-flex items-center gap-1.5 text-small font-normal text-forest hover:text-forest-deep transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>{t('Your legal question')}</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            {/* Language dropdown selector pill */}
            <div className="relative inline-flex items-center">
              <select
                value={language.shortCode}
                onChange={(e) => handleLanguageChange(resolveLanguage(e.target.value))}
                aria-label={t('Select conversation language')}
                className="appearance-none rounded-full border border-line bg-raised py-1.5 pl-3.5 pr-8 text-small font-normal text-ink hover:border-forest/40 focus:outline-none cursor-pointer"
              >
                <option value="hi">हिन्दी / English</option>
                <option value="en">English / हिन्दी</option>
                <option value="ta">தமிழ் (Tamil)</option>
                <option value="bn">বাংলা (Bengali)</option>
                <option value="te">తెలుగు (Telugu)</option>
                <option value="mr">मराठी (Marathi)</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-muted" />
            </div>

            {/* Monogram circle avatar */}
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sunk text-caption font-medium text-forest"
            >
              {userInitials}
            </span>
          </div>
        </header>

        {/* Emergency helpline banner */}
        <aside aria-label={t('Emergency helpline notice')}>
          <Notice tone="emergency" bar role="note" className="justify-center text-center text-caption py-1.5">
            {i18n.emergencyBanner}
          </Notice>
        </aside>

        {/* 2-Column Main Body: Center Chat & Right Checklist/Pixel art */}
        <div className="flex-1 p-4 sm:p-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] items-start">
          {/* Main White Raised Container */}
          <main className="rounded-sheet border border-line bg-raised p-6 sm:p-8 flex flex-col min-h-[700px] shadow-paper">
            {/* Title & subtitle */}
            <div className="mb-6">
              <h1 className="font-display text-forest text-h1 font-normal leading-tight">
                {i18n.deskTitle || t("Let's find your next step.")}
              </h1>
              <p className="mt-2 text-body text-ink-soft">
                {i18n.deskSubtitle || t('Tell us what happened, in your own words.')}
              </p>
            </div>

            {consentError && <Notice tone="warning" className="mb-4">{consentError}</Notice>}

            {availability && !availability.chat && stage !== 'chat' && (
              <Notice tone="info" className="mb-6 sm:items-center">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p>
                    {t('AI guidance is not connected in this preview. You can still browse advocates.')}
                  </p>
                  <Link href="/discover" className={buttonClass({ variant: 'secondary', size: 'sm', className: 'shrink-0' })}>
                    {t('Find an advocate')}
                  </Link>
                </div>
              </Notice>
            )}

            {/* STAGE: RECORD */}
            {stage === 'record' && (
              <div className="flex-1 flex flex-col justify-center items-center py-6">
                <div className="w-full max-w-lg rounded-panel border border-line bg-paper/50 p-6 md:p-8 text-center">
                  <VoiceInput
                    language={language}
                    i18n={i18n}
                    onTranscriptComplete={handleVoiceTranscriptComplete}
                    autoStart={voiceParam === '1'}
                  />

                  <div className="mt-7 flex w-full items-center justify-center border-t border-line-soft pt-5">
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

                {/* Example questions */}
                <div className="mt-8 w-full max-w-lg text-left">
                  <p className="text-caption font-medium uppercase tracking-wider text-brass">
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
                          className="group flex min-h-11 w-full items-center justify-between gap-4 px-1 py-2.5 text-left text-small text-ink-soft transition-colors duration-base hover:text-forest"
                        >
                          <span>{example}</span>
                          <span aria-hidden className="text-forest transition-transform duration-base group-hover:translate-x-1">&rarr;</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* STAGE: REVIEW TRANSCRIPT */}
            {stage === 'review' && (
              <div className="flex-1 flex flex-col justify-center py-4">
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

            {/* STAGE: CHAT THREAD */}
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
                onReviewTranscript={() => {
                  if (messages.length > 0) {
                    setDraftTranscript(messages[0].content);
                    setStage('review');
                  }
                }}
              />
            )}
          </main>

          {/* =========================================================================
              RIGHT SIDEBAR (Matching Mockup 2)
              ========================================================================= */}
          <aside className="space-y-4">
            {/* Top Pixel Artwork Panel with Court Tabs Header */}
            <div>
              <div className="flex justify-end px-3">
                <CourtTabs className="mb-[1px]" />
              </div>
              <div className="rounded-sheet border border-line bg-raised overflow-hidden shadow-paper p-3">
                <div className="relative w-full aspect-square rounded-panel overflow-hidden border border-line bg-[#152B23]">
                  <PixelArtwork variant="intake" className="w-full h-full" />
                </div>
              </div>
            </div>

            {/* Your Next Steps Checklist Card */}
            <div className="rounded-sheet border border-line bg-raised p-5 sm:p-6 shadow-paper">
              <h2 className="font-display text-forest text-h3 font-medium mb-4">
                {t('Your next steps')}
              </h2>

              <ul className="space-y-3.5">
                <li>
                  <label className="flex items-center gap-3 cursor-pointer select-none">
                    <span
                      onClick={() => toggleStep('transcript')}
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border transition-colors ${
                        checkedSteps.transcript
                          ? 'border-forest bg-forest text-white'
                          : 'border-line-strong bg-raised hover:border-forest/60'
                      }`}
                    >
                      {checkedSteps.transcript && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <span className={`text-small ${checkedSteps.transcript ? 'line-through text-muted' : 'text-ink-soft'}`}>
                      {t('Review your transcript')}
                    </span>
                  </label>
                </li>

                <li>
                  <label className="flex items-center gap-3 cursor-pointer select-none">
                    <span
                      onClick={() => toggleStep('agreement')}
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border transition-colors ${
                        checkedSteps.agreement
                          ? 'border-forest bg-forest text-white'
                          : 'border-line-strong bg-raised hover:border-forest/60'
                      }`}
                    >
                      {checkedSteps.agreement && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <span className={`text-small ${checkedSteps.agreement ? 'line-through text-muted' : 'text-ink-soft'}`}>
                      {t('Gather your rental agreement')}
                    </span>
                  </label>
                </li>

                <li>
                  <label className="flex items-center gap-3 cursor-pointer select-none">
                    <span
                      onClick={() => toggleStep('advocates')}
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border transition-colors ${
                        checkedSteps.advocates
                          ? 'border-forest bg-forest text-white'
                          : 'border-line-strong bg-raised hover:border-forest/60'
                      }`}
                    >
                      {checkedSteps.advocates && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <span className={`text-small ${checkedSteps.advocates ? 'line-through text-muted' : 'text-ink-soft'}`}>
                      {t('Explore suitable advocates')}
                    </span>
                  </label>
                </li>
              </ul>
            </div>

            {/* Save this conversation toggle card */}
            <div className="rounded-sheet border border-line bg-raised p-5 shadow-paper flex items-center justify-between gap-3">
              <span className="text-small font-normal text-ink">
                {t('Save this conversation')}
              </span>

              {/* iOS style toggle switch */}
              <button
                type="button"
                role="switch"
                aria-checked={saveConversation}
                disabled={isStreaming || savingConsent}
                onClick={() => void changeSaveConsent(!saveConversation)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none disabled:opacity-50 ${
                  saveConversation ? 'bg-forest' : 'bg-sunk-deep'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                    saveConversation ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Subtle legal disclaimer note */}
            <p className="text-caption text-muted italic px-1">
              {t('General information, not legal advice.')}
            </p>
          </aside>
        </div>
      </div>
    </div>
  );
}

function AskFallbackLabel() {
  const t = useT();
  return (
    <span className="font-display text-small tracking-wide text-forest">
      {t('Opening NyayLink Intake Desk…')}
    </span>
  );
}

export default function AskPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-paper flex items-center justify-center text-forest">
          <div className="flex flex-col items-center space-y-3">
            <svg
              className="nl-spin h-6 w-6 text-forest"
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
