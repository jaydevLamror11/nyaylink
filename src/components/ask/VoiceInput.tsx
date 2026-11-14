'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useT } from '@/lib/i18n/locale';
import { LanguageInfo } from '@/lib/languages';
import { AskI18nStrings } from '@/lib/i18n/ask';
import { Notice } from '@/components/primitives/Notice';
import { buttonClass } from '@/components/primitives/styles';
import { aiApi } from '@/lib/api/ai';
import { toMonoWav } from '@/lib/ai/audio';

interface Recognition {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((event: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start(): void; stop(): void;
}
interface VoiceInputProps {
  language: LanguageInfo; i18n: AskI18nStrings;
  onTranscriptComplete: (transcript: string) => void; autoStart?: boolean;
}

export function VoiceInput({ language, i18n, onTranscriptComplete, autoStart = false }: VoiceInputProps) {
  const t = useT();
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [volumeLevel, setVolumeLevel] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const recognitionRef = useRef<Recognition | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const frameRef = useRef<number | null>(null);
  const transcriptRef = useRef('');
  const chunksRef = useRef<Blob[]>([]);
  const recordingRef = useRef(false);
  const mountedRef = useRef(true);
  const startingRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  const cleanup = useCallback(() => {
    recordingRef.current = false;
    if (timerRef.current) clearInterval(timerRef.current);
    if (frameRef.current) cancelAnimationFrame(frameRef.current);
    if (recognitionRef.current) {
      recognitionRef.current.onend = null;
      recognitionRef.current.onresult = null;
      recognitionRef.current.onerror = null;
      try { recognitionRef.current.stop(); } catch { /* already stopped */ }
      recognitionRef.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    void contextRef.current?.close().catch(() => undefined);
    contextRef.current = null;
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
      const recorder = recorderRef.current;
      if (recorder) {
        recorder.onstop = null;
        recorder.ondataavailable = null;
        if (recorder.state !== 'inactive') recorder.stop();
      }
      chunksRef.current = [];
      cleanup();
    };
  }, [cleanup]);

  const handleStopRecording = async () => {
    if (!recordingRef.current) return;
    recordingRef.current = false;
    setIsRecording(false);
    setIsProcessing(true);
    // Stopping recognition cannot prevent the recorder's final dataavailable event.
    const recorder = recorderRef.current;
    let audio: Blob | null = null;
    if (recorder && recorder.state !== 'inactive') {
      audio = await new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunksRef.current, { type: recorder.mimeType }));
        recorder.stop();
      });
    }
    const browserTranscript = transcriptRef.current;
    cleanup();
    setVolumeLevel(0);
    let transcript = browserTranscript;
    try {
      if (audio?.size) {
        const wav = await toMonoWav(audio);
        if (!mountedRef.current) return;
        const controller = new AbortController();
        abortRef.current = controller;
        transcript = await aiApi.stt(wav, language.code, controller.signal) || browserTranscript;
      }
    } catch { /* Both server providers failed: keep the browser transcript for review. */ }
    finally { chunksRef.current = []; recorderRef.current = null; }
    if (!mountedRef.current) return;
    setIsProcessing(false);
    if (transcript.trim()) onTranscriptComplete(transcript.trim().slice(0, 4000));
    else setErrorMessage('No speech detected. Please speak clearly or write your question below.');
  };

  const startRecording = async () => {
    if (recordingRef.current || startingRef.current) return;
    startingRef.current = true;
    setErrorMessage(null);
    setLiveTranscript('');
    setElapsedSeconds(0);
    transcriptRef.current = '';
    chunksRef.current = [];
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: {
        channelCount: 1, sampleRate: 16000, echoCancellation: true, noiseSuppression: true,
      } });
      if (!mountedRef.current) { stream.getTracks().forEach((track) => track.stop()); return; }
      streamRef.current = stream;
      recordingRef.current = true;
      setIsRecording(true);
      // Record one whole Opus clip alongside Web Speech, never upload partial container fragments.
      if (typeof MediaRecorder !== 'undefined') {
        const mime = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4']
          .find((type) => MediaRecorder.isTypeSupported(type));
        const recorder = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 16000 });
        recorderRef.current = recorder;
        recorder.ondataavailable = (event) => { if (event.data.size) chunksRef.current.push(event.data); };
        recorder.start();
      }
      const speechWindow = window as typeof window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
      const Speech = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
      if (Speech) {
        try {
          const recognition = new Speech();
          recognitionRef.current = recognition;
          recognition.lang = language.code;
          recognition.continuous = true;
          recognition.interimResults = true;
          let finalText = '';
          recognition.onresult = (event) => {
            let partial = '';
            // A result list contains all current results; rebuild it rather than duplicating final segments.
            for (let i = 0; i < event.results.length; i++) partial += event.results[i][0].transcript + ' ';
            transcriptRef.current = (finalText + partial).trim();
            setLiveTranscript(transcriptRef.current);
          };
          recognition.onend = () => {
            finalText = transcriptRef.current + ' ';
            if (recordingRef.current) { try { recognition.start(); } catch { /* use the recording */ } }
          };
          recognition.onerror = () => undefined;
          recognition.start();
        } catch { /* The recording remains available without browser speech recognition. */ }
      }
      if (!recorderRef.current && !recognitionRef.current) throw new Error('Recording unavailable');
      const context = new AudioContext();
      contextRef.current = context;
      const analyser = context.createAnalyser();
      analyser.fftSize = 256;
      context.createMediaStreamSource(stream).connect(analyser);
      const levels = new Uint8Array(analyser.frequencyBinCount);
      const meter = () => {
        if (!recordingRef.current) return;
        analyser.getByteFrequencyData(levels);
        setVolumeLevel(Math.min(1, levels.reduce((sum, level) => sum + level, 0) / levels.length / 90));
        frameRef.current = requestAnimationFrame(meter);
      };
      meter();
      const started = Date.now();
      timerRef.current = setInterval(() => {
        const seconds = Math.floor((Date.now() - started) / 1000);
        setElapsedSeconds(Math.min(60, seconds));
        if (seconds >= 60) void handleStopRecording();
      }, 200);
    } catch {
      cleanup();
      setIsRecording(false);
      setErrorMessage('Microphone access was denied. Please allow microphone permissions in your browser or type your query below.');
    } finally { startingRef.current = false; }
  };

  const startedAutomatically = useRef(false);
  useEffect(() => {
    if (autoStart && !startedAutomatically.current) {
      startedAutomatically.current = true;
      void startRecording();
    }
    // Automatic start happens once per mount; subsequent recordings require a user gesture.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart]);
  const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

  return (
    <div className="w-full flex flex-col items-center text-center">
      {/* Mic Button & Pulse Visualizer */}
      <div className="relative flex items-center justify-center mb-6">
        {/* Subtle ripple rings when recording */}
        {isRecording && (
          <>
            <div
              className="absolute rounded-full border border-brass/40 pointer-events-none transition-all duration-300"
              style={{
                width: `${56 + volumeLevel * 48}px`,
                height: `${56 + volumeLevel * 48}px`,
                opacity: 0.4 + volumeLevel * 0.6,
              }}
            />
            <div
              className="absolute rounded-full border border-brass/20 pointer-events-none transition-all duration-500"
              style={{
                width: `${56 + volumeLevel * 96}px`,
                height: `${56 + volumeLevel * 96}px`,
                opacity: 0.2 + volumeLevel * 0.4,
              }}
            />
          </>
        )}

        {/* 56px circular mic button */}
        <button
          type="button"
          onClick={isRecording ? handleStopRecording : startRecording}
          disabled={isProcessing}
          aria-label={isRecording ? i18n.stopRecording : i18n.tapToSpeak}
          className={`relative z-10 w-14 h-14 rounded-full flex items-center justify-center transition-all duration-base ${
            isRecording
              ? 'bg-forest text-white shadow-lift scale-105'
              : 'border border-line-strong bg-sage text-forest hover:bg-sage-deep active:scale-95 shadow-xs'
          }`}
        >
          {isRecording ? (
            // Stop icon
            <svg
              className="w-5 h-5 fill-current"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect x="6" y="6" width="12" height="12" rx="2" />
            </svg>
          ) : (
            // Microphone icon
            <svg
              className="w-6 h-6 stroke-current fill-none"
              viewBox="0 0 24 24"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
              <line x1="12" y1="19" x2="12" y2="22" />
            </svg>
          )}
        </button>
      </div>

      {/* Status indicator & live volume meter */}
      <div className="flex flex-col items-center min-h-[48px]">
        {isRecording ? (
          <div className="flex flex-col items-center space-y-2">
            <div className="flex items-center space-x-3 text-sm text-ink">
              <span className="w-2.5 h-2.5 rounded-full bg-danger animate-ping inline-block" />
              <span className="font-medium tracking-wide text-forest">{i18n.listening}</span>
              <span className="text-muted font-mono text-xs">
                {formatTime(elapsedSeconds)} / 1:00
              </span>
            </div>

            {/* Audio level meter bars in warm brass */}
            <div className="flex items-center space-x-1.5 h-4 mt-1" aria-hidden="true">
              {[0.4, 0.7, 1.0, 0.8, 0.5, 0.9, 0.6, 0.8, 0.4].map((multiplier, idx) => {
                const height = Math.max(3, Math.min(18, volumeLevel * 24 * multiplier));
                return (
                  <div
                    key={idx}
                    className="w-1 bg-brass rounded-full transition-all duration-75"
                    style={{ height: `${height}px` }}
                  />
                );
              })}
            </div>
          </div>
        ) : isProcessing ? (
          <div className="flex items-center space-x-2 text-sm text-forest">
            <svg
              className="nl-spin h-4 w-4 text-forest"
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
            <span>{t('Transcribing audio…')}</span>
          </div>
        ) : (
          <p className="text-sm font-medium text-forest">{i18n.tapToSpeak}</p>
        )}
      </div>

      {/* Live transcript preview while speaking */}
      {isRecording && liveTranscript && (
        <div className="mt-4 max-h-32 w-full max-w-xl overflow-y-auto rounded-control border border-line bg-sunk p-4 text-left text-small italic text-ink-soft">
          &ldquo;{liveTranscript}&rdquo;
        </div>
      )}

      {/* Done speaking button when recording */}
      {isRecording && (
        <button
          type="button"
          onClick={handleStopRecording}
          className={buttonClass({ variant: 'primary', size: 'md', className: 'mt-4' })}
        >
          {i18n.stopRecording} →
        </button>
      )}

      {/* Error message if any */}
      {errorMessage && (
        <Notice tone="warning" className="mt-4 max-w-md text-left">{t.opt(errorMessage)}</Notice>
      )}

      {/* Privacy notice */}
      <p className="mt-6 max-w-md text-caption text-muted">
        {i18n.voiceNotice}
      </p>
    </div>
  );
}
