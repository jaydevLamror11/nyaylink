'use client';

import React, { useState, useEffect, useRef, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  MessageSquare,
  Users,
  FolderClosed,
  FileText,
  HelpCircle,
  Settings,
  ChevronLeft,
  ChevronDown,
  Check,
  Mic,
  ArrowRight,
  Square,
} from 'lucide-react';
import { useLocale, useT } from '@/lib/i18n/locale';
import { type Locale } from '@/lib/i18n/translate';
import {
  SUPPORTED_LANGUAGES,
  resolveLanguage,
  type LanguageInfo,
} from '@/lib/languages';
import { getAskStrings, type AskI18nStrings } from '@/lib/i18n/ask';
import { aiApi } from '@/lib/api/ai';
import { ApiError } from '@/lib/api/types';
import { useSession } from '@/lib/auth/use-session';
import { PixelArtwork } from '@/components/decorative/PixelArtwork';
import { CourtTabs } from '@/components/decorative/CourtTabs';
import { BrandIcon, BrandLogo } from '@/components/BrandLogo';
import { Notice } from '@/components/primitives/Notice';
import { ChatThread, type DisplayMessage } from '@/components/ask/ChatThread';
import { TranscriptReview } from '@/components/ask/TranscriptReview';

type ConsultationStage = 'record' | 'review' | 'chat';

function AskPageContent() {
  const t = useT();
  const { locale, setLocale } = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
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
  useEffect(() => {
    void aiApi.availability().catch(() => undefined);
  }, []);

  // Flow stage
  const [stage, setStage] = useState<ConsultationStage>('record');
  const [draftTranscript, setDraftTranscript] = useState<string>('');
  const [inputText, setInputText] = useState<string>('');
  const [isSending, setIsSending] = useState(false);

  // Audio recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [volumeLevel, setVolumeLevel] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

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
      setInputText(queryParam);
      setStage('review');
    } else if (voiceParam === '1') {
      setStage('record');
    }
  }, [queryParam, voiceParam]);

  const handleLanguageChange = (newLang: LanguageInfo) => {
    setLanguage(newLang);
    setI18n(getAskStrings(newLang.code));
    if (newLang.shortCode === 'hi' || newLang.shortCode === 'en') {
      setLocale(newLang.shortCode as Locale);
    }
  };

  const previousLocale = useRef(locale);
  useEffect(() => {
    if (previousLocale.current === locale) return;
    previousLocale.current = locale;
    if (language.shortCode !== locale) handleLanguageChange(resolveLanguage(locale));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale]);

  const executeChatRequest = async (userText: string) => {
    const controller = new AbortController();
    streamAbort.current = controller;
    setIsStreaming(true);
    setStreamingContent('');

    let accumulated = '';
    let parsedIntake: any = null;

    try {
      await aiApi.chat(
        {
          message: userText,
          language: language.code,
          consultationId,
          saveConversation,
        },
        {
          meta: (id: string) => {
            setConsultationId(id);
            try {
              if (saveConversation) sessionStorage.setItem('nyaylink:saved-consultation', id);
            } catch {
              /* storage disabled */
            }
          },
          token: (piece) => {
            accumulated += piece;
            setStreamingContent(accumulated);
          },
          intake: (intake) => {
            parsedIntake = intake;
          },
        },
        controller.signal
      );
      setMessages((prev) => [
        ...prev,
        { id: `asst_${Date.now()}`, role: 'assistant', content: accumulated, intake: parsedIntake },
      ]);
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

  const handleComposerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = inputText.trim();
    if (!q || isStreaming) return;
    setInputText('');
    void handleSendQuery(q);
  };

  const handleVoiceToggle = async () => {
    if (isRecording) {
      // Stop recording
      if (timerRef.current) clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
      void audioContextRef.current?.close().catch(() => undefined);
      setIsRecording(false);
      setRecordingSeconds(0);
      setVolumeLevel(0);
    } else {
      // Start recording
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        const recorder = new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;
        recorder.start();

        setIsRecording(true);
        setRecordingSeconds(0);
        timerRef.current = setInterval(() => {
          setRecordingSeconds((s) => s + 1);
        }, 1000);
      } catch {
        // Fallback or permission notice
      }
    }
  };

  const userInitials = session?.name
    ? session.name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((n) => n[0])
        .join('')
        .toUpperCase()
    : null;

  // Dynamic checklist steps derived from conversation & intake state
  const latestIntake = messages.slice().reverse().find((m) => m.role === 'assistant' && m.intake)?.intake;
  const checklistSteps = useMemo(() => {
    if (latestIntake?.documents_needed && latestIntake.documents_needed.length > 0) {
      return [
        { key: 'summary', label: t('Review your legal summary') },
        ...latestIntake.documents_needed.slice(0, 4).map((doc: string, idx: number) => ({
          key: `doc_${idx}`,
          label: `${t('Gather')}: ${doc}`,
        })),
        { key: 'advocates', label: t('Explore suitable advocates') },
      ];
    }
    if (stage === 'chat' && messages.length > 0) {
      return [
        { key: 'details', label: t('Describe what happened in detail') },
        { key: 'clarify', label: t('Answer clarifying questions') },
        { key: 'checklist', label: t('Review your personalized document checklist') },
      ];
    }
    return [
      { key: 'transcript', label: t('Review your transcript') },
      { key: 'agreement', label: t('Gather your documents or agreements') },
      { key: 'advocates', label: t('Explore suitable advocates') },
    ];
  }, [latestIntake, messages, stage, t]);

  return (
    <div className="min-h-[100dvh] w-full bg-paper flex flex-col md:flex-row">
      {/* =========================================================================
          LEFT WORKSPACE SIDEBAR (Matching Mockup 2)
          ========================================================================= */}
      <aside
        aria-label={t('Workspace navigation')}
        className="w-full md:w-64 border-r border-line bg-paper/95 flex flex-col justify-between shrink-0 p-5 md:py-6"
      >
        <div className="space-y-6">
          {/* Logo with Link Icon */}
          <div className="flex items-center px-1">
            <BrandLogo size="md" />
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            <Link
              href="/ask"
              className="flex items-center gap-3 rounded-control px-3.5 py-2.5 text-small font-medium bg-sage text-forest shadow-xs"
            >
              <MessageSquare className="h-4 w-4" />
              <span>{t('Ask NyayLink')}</span>
            </Link>

            <Link
              href="/discover"
              className="flex items-center gap-3 rounded-control px-3.5 py-2.5 text-small text-ink-soft hover:bg-sunk hover:text-forest transition-colors"
            >
              <Users className="h-4 w-4" />
              <span>{t('Find an advocate')}</span>
            </Link>

            <Link
              href="/my-cases"
              className="flex items-center gap-3 rounded-control px-3.5 py-2.5 text-small text-ink-soft hover:bg-sunk hover:text-forest transition-colors"
            >
              <FolderClosed className="h-4 w-4" />
              <span>{t('My cases')}</span>
            </Link>

            <Link
              href="/account/documents"
              className="flex items-center gap-3 rounded-control px-3.5 py-2.5 text-small text-ink-soft hover:bg-sunk hover:text-forest transition-colors"
            >
              <FileText className="h-4 w-4" />
              <span>{t('Documents')}</span>
            </Link>
          </nav>
        </div>

        {/* Footer Support links */}
        <div className="pt-6 border-t border-line-soft space-y-1">
          <Link
            href="/privacy"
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

            {/* Real Monogram circle avatar or Sign in link */}
            {userInitials ? (
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sage text-caption font-medium text-forest"
                title={session?.name}
              >
                {userInitials}
              </span>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center rounded-full border border-line bg-raised px-3.5 py-1 text-small font-medium text-forest hover:bg-sunk transition-colors"
              >
                {t('Sign in')}
              </Link>
            )}
          </div>
        </header>

        {/* Emergency helpline banner */}
        <aside aria-label={t('Emergency helpline notice')}>
          <Notice tone="emergency" bar role="note" className="justify-center text-center text-caption py-1.5">
            {i18n.emergencyBanner}
          </Notice>
        </aside>

        {/* 2-Column Main Body: Open Working Area & Right Sidebar */}
        <div className="flex-1 p-5 sm:p-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] items-start">
          {/* Main Working Area: Open layout directly on paper, no redundant card nesting */}
          <main className="flex flex-col min-h-[640px] justify-between">
            {/* Title & subtitle */}
            <div>
              <h1 className="font-display text-forest text-[clamp(32px,3.5vw,44px)] font-normal leading-[1.1]">
                {i18n.deskTitle || t("Let's find your next step.")}
              </h1>
              <p className="mt-2 text-[16px] text-ink-soft">
                {i18n.deskSubtitle || t('Tell us what happened, in your own words.')}
              </p>
            </div>

            {consentError && <Notice tone="warning" className="my-4">{consentError}</Notice>}

            {/* Conversation Region */}
            <div className="flex-1 py-8 flex flex-col justify-center">
              {stage === 'review' ? (
                <TranscriptReview
                  initialText={draftTranscript || inputText}
                  language={language}
                  i18n={i18n}
                  onSend={handleSendQuery}
                  onRecordAgain={() => {
                    setDraftTranscript('');
                    setStage('record');
                  }}
                  isSending={isSending}
                />
              ) : messages.length > 0 ? (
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
              ) : (
                /* Initial Welcome & Neutral Guidance */
                <div className="space-y-6 my-auto max-w-2xl nl-fade-up py-4">
                  <div className="rounded-[20px] border border-line bg-raised/70 p-6 sm:p-7 shadow-xs">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brass/15 text-brass-deep">
                        <BrandIcon className="h-4.5 w-4.5" />
                      </div>
                      <h2 className="font-display text-forest text-[20px] sm:text-[22px] font-medium">
                        {t('How pre-consultation works')}
                      </h2>
                    </div>
                    <p className="text-body text-ink-soft leading-relaxed">
                      {t('NyayLink helps you understand your legal options in simple, plain language before you speak to a lawyer.')}
                    </p>

                    <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-line-soft">
                      <div className="space-y-1">
                        <span className="text-[11px] font-semibold text-brass-deep uppercase tracking-wider">1. {t('Speak or type')}</span>
                        <p className="text-caption text-ink-soft">{t('Describe what happened in Hindi, English, or your own language.')}</p>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[11px] font-semibold text-brass-deep uppercase tracking-wider">2. {t('Know your rights')}</span>
                        <p className="text-caption text-ink-soft">{t('Get plain-language legal options and a required document checklist.')}</p>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[11px] font-semibold text-brass-deep uppercase tracking-wider">3. {t('Verified advocate')}</span>
                        <p className="text-caption text-ink-soft">{t('Connect with verified advocates matching your specific matter.')}</p>
                      </div>
                    </div>
                  </div>

                  {/* Neutral Topic Starters */}
                  <div className="flex flex-wrap items-center gap-2 pt-1 text-caption text-muted">
                    <span className="font-medium text-ink-soft">{t('Common topics:')}</span>
                    {[
                      { en: 'Security deposit or tenancy', hi: 'सुरक्षा जमा या किरायेदारी' },
                      { en: 'Unpaid salary or employment', hi: 'बकाया वेतन या रोजगार' },
                      { en: 'Consumer refund or defective goods', hi: 'उपभोक्ता रिफंड या ख़राब सामान' },
                    ].map((topic) => {
                      const text = language.shortCode === 'hi' ? topic.hi : topic.en;
                      return (
                        <button
                          key={topic.en}
                          type="button"
                          onClick={() => setInputText(text)}
                          className="rounded-full border border-line bg-raised px-3 py-1 text-caption text-forest hover:border-forest/50 hover:bg-sage/40 transition-colors"
                        >
                          {text}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Input Composer Area Matching Mockup 2 */}
            {stage !== 'review' && (
              <div className="pt-4 space-y-3">
                <form
                  onSubmit={handleComposerSubmit}
                  className="rounded-[22px] border border-line bg-raised p-3 sm:p-4 shadow-paper transition-all focus-within:border-forest/60"
                >
                  <div className="flex items-center justify-between gap-3">
                    {/* Circular Dark Forest Mic Button */}
                    <button
                      type="button"
                      onClick={handleVoiceToggle}
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-all shadow-xs ${
                        isRecording
                          ? 'bg-danger text-white animate-pulse'
                          : 'bg-forest text-white hover:bg-forest-deep active:scale-95'
                      }`}
                      title={isRecording ? t('Stop recording') : t('Speak your question')}
                      aria-label={isRecording ? t('Stop recording') : t('Speak your question')}
                    >
                      {isRecording ? (
                        <Square className="h-4 w-4 fill-current" />
                      ) : (
                        <Mic className="h-5 w-5" />
                      )}
                    </button>

                    {/* Audio Waveform in Muted Brass Tone */}
                    <div
                      className="flex-1 flex items-center justify-center gap-1.5 h-6 px-2 overflow-hidden"
                      aria-hidden="true"
                    >
                      {isRecording && (
                        <span className="text-caption font-mono font-medium text-danger mr-1">
                          0:{recordingSeconds.toString().padStart(2, '0')}
                        </span>
                      )}
                      {[6, 12, 18, 14, 22, 16, 10, 18, 24, 15, 8, 14, 20, 12, 7, 16, 22, 11, 6].map((h, i) => (
                        <span
                          key={i}
                          className={`w-[2px] rounded-full transition-all duration-75 ${
                            isRecording ? 'bg-forest animate-pulse' : 'bg-brass/60'
                          }`}
                          style={{
                            height: isRecording
                              ? `${Math.max(4, (h * (volumeLevel || 1.2)) % 24)}px`
                              : `${h}px`,
                          }}
                        />
                      ))}
                    </div>

                    {/* Language Tag */}
                    <span className="rounded-full bg-sunk/80 px-2.5 py-1 text-caption font-medium text-ink">
                      {language.shortCode === 'hi' ? 'हिन्दी' : 'English'}
                    </span>

                    {/* Divider */}
                    <span className="h-5 w-px bg-line-strong" aria-hidden />

                    {/* Circular Dark Forest Send Button */}
                    <button
                      type="submit"
                      disabled={!inputText.trim() || isStreaming}
                      aria-label={t('Send')}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-forest text-white transition-all hover:bg-forest-deep active:scale-95 disabled:opacity-40 shadow-xs"
                    >
                      <ArrowRight className="h-5 w-5" />
                    </button>
                  </div>

                  {/* Text Input Row */}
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

                {/* Centered 'Review transcript' button */}
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      setDraftTranscript(inputText || (messages[0]?.content ?? ''));
                      setStage('review');
                    }}
                    className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2 text-small font-medium text-white hover:bg-forest-deep transition-colors shadow-xs"
                  >
                    <FileText className="h-4 w-4" />
                    <span>{t('Review transcript')}</span>
                  </button>
                </div>
              </div>
            )}
          </main>

          {/* =========================================================================
              RIGHT SIDEBAR (Matching Mockup 2)
              ========================================================================= */}
          <aside className="space-y-5">
            {/* Top Square Pixel Artwork Panel with Court Tabs Header */}
            <div>
              <div className="flex justify-end px-3">
                <CourtTabs className="mb-[1px]" />
              </div>
              <div className="rounded-[20px] border border-line bg-raised overflow-hidden shadow-paper p-3">
                <div className="relative w-full aspect-square rounded-[14px] overflow-hidden border border-line bg-[#0B1C15]">
                  <PixelArtwork variant="intake" className="w-full h-full" />
                </div>
              </div>
            </div>

            {/* Your Next Steps Checklist Card */}
            <div className="rounded-[20px] border border-line bg-raised p-5 sm:p-6 shadow-paper">
              <h2 className="font-display text-forest text-[22px] font-normal mb-4">
                {t('Your next steps')}
              </h2>

              <ul className="space-y-3.5">
                {checklistSteps.map((s: { key: string; label: string }) => {
                  const isChecked = !!checkedSteps[s.key];
                  return (
                    <li key={s.key}>
                      <label className="flex items-center gap-3 cursor-pointer select-none">
                        <span
                          onClick={() => toggleStep(s.key)}
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border transition-colors ${
                            isChecked
                              ? 'border-forest bg-forest text-white'
                              : 'border-line-strong bg-raised hover:border-forest/60'
                          }`}
                        >
                          {isChecked && <Check className="h-3.5 w-3.5" />}
                        </span>
                        <span className={`text-small ${isChecked ? 'line-through text-muted' : 'text-ink-soft'}`}>
                          {s.label}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Save this conversation toggle card */}
            <div className="rounded-[20px] border border-line bg-raised p-5 shadow-paper flex items-center justify-between gap-3">
              <span className="text-small font-normal text-ink">
                {t('Save this conversation')}
              </span>

              {/* iOS style toggle switch */}
              <button
                type="button"
                role="switch"
                aria-checked={saveConversation}
                disabled={savingConsent}
                onClick={() => changeSaveConsent(!saveConversation)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  saveConversation ? 'bg-forest' : 'bg-sunk-deep'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    saveConversation ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Legal / General Information Disclaimer */}
            <p className="text-caption italic text-muted text-center px-2">
              {t('General information, not legal advice.')}
            </p>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default function AskPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-paper flex items-center justify-center"><p className="text-forest font-display">Loading...</p></div>}>
      <AskPageContent />
    </Suspense>
  );
}
