'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useT } from '@/lib/i18n/locale';
import { LanguageInfo } from '@/lib/languages';
import { AskI18nStrings } from '@/lib/i18n/ask';
import { Notice } from '@/components/primitives/Notice';
import { buttonClass } from '@/components/primitives/styles';

interface VoiceInputProps {
  language: LanguageInfo;
  i18n: AskI18nStrings;
  onTranscriptComplete: (transcript: string) => void;
  autoStart?: boolean;
}

export function VoiceInput({
  language,
  i18n,
  onTranscriptComplete,
  autoStart = false,
}: VoiceInputProps) {
  const t = useT();
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [volumeLevel, setVolumeLevel] = useState(0); // 0 to 1
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isRecordingRef = useRef(false);
  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const accumulatedTranscriptRef = useRef<string>('');
  const streamRef = useRef<MediaStream | null>(null);
  const usingWebSpeechRef = useRef(false);

  // Maximum recording time: 5 minutes (300 seconds)
  const MAX_RECORDING_SECONDS = 300;

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopAllMedia();
    };
  }, []);

  const stopAllMedia = useCallback(() => {
    isRecordingRef.current = false;
    setIsRecording(false);

    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }

    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
      mediaRecorderRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      try {
        audioContextRef.current.close();
      } catch {
        // ignore
      }
      audioContextRef.current = null;
    }

    setVolumeLevel(0);
  }, []);

  // Web Audio volume visualizer
  const setupAudioMeter = (stream: MediaStream) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;

      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const updateVolume = () => {
        if (!isRecordingRef.current) return;
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const avg = sum / dataArray.length;
        // Normalize between 0 and 1
        const normalized = Math.min(1, avg / 90);
        setVolumeLevel(normalized);
        animFrameRef.current = requestAnimationFrame(updateVolume);
      };

      updateVolume();
    } catch (err) {
      console.warn('AudioContext volume meter could not be started:', err);
    }
  };

  // Fallback: Send audio chunk to server STT endpoint
  const sendChunkToSTT = async (chunkBlob: Blob): Promise<string> => {
    if (chunkBlob.size === 0) return '';
    try {
      const formData = new FormData();
      formData.append('file', chunkBlob, 'audio.webm');
      formData.append('language', language.code);

      const res = await fetch('/api/stt', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        console.warn('Server STT chunk transcription returned status', res.status);
        return '';
      }

      const data = await res.json();
      return data.text || '';
    } catch (err) {
      console.warn('Server STT chunk transcription error:', err);
      return '';
    }
  };

  const startRecording = async () => {
    setErrorMessage(null);
    setLiveTranscript('');
    accumulatedTranscriptRef.current = '';
    setElapsedSeconds(0);

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 16000,
        },
      });
      streamRef.current = stream;
    } catch (err: any) {
      console.error('Microphone permission denied or unavailable:', err);
      setErrorMessage(
        'Microphone access was denied. Please allow microphone permissions in your browser or type your query below.'
      );
      return;
    }

    isRecordingRef.current = true;
    setIsRecording(true);
    setupAudioMeter(stream);

    // Start 5-minute timer
    let count = 0;
    timerIntervalRef.current = setInterval(() => {
      count++;
      setElapsedSeconds(count);
      if (count >= MAX_RECORDING_SECONDS) {
        // Cap reached
        handleStopRecording();
      }
    }, 1000);

    // Check for Web Speech API support
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      usingWebSpeechRef.current = true;
      try {
        const recognition = new SpeechRecognition();
        recognitionRef.current = recognition;
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = language.code;

        let finalSegments = '';

        recognition.onresult = (event: any) => {
          let interimText = '';
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            const piece = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalSegments += piece + ' ';
              accumulatedTranscriptRef.current = finalSegments.trim();
            } else {
              interimText += piece;
            }
          }
          const combined = (finalSegments + ' ' + interimText).trim();
          setLiveTranscript(combined);
        };

        recognition.onerror = (event: any) => {
          console.warn('[Web Speech API error]', event.error);
          if (event.error === 'not-allowed') {
            setErrorMessage('Microphone access not allowed.');
            stopAllMedia();
          }
        };

        recognition.onend = () => {
          // If still marked as recording, restart recognition (handles browser timeout)
          if (isRecordingRef.current) {
            try {
              recognition.start();
            } catch {
              // Ignore restart error
            }
          }
        };

        recognition.start();
        return;
      } catch (err) {
        console.warn('Web Speech API failed to initialize, falling back to MediaRecorder:', err);
      }
    }

    // Fallback: MediaRecorder at 16kHz with 8-second chunk slicing
    usingWebSpeechRef.current = false;
    try {
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : 'audio/webm';

      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;

      const audioChunks: Blob[] = [];

      mediaRecorder.ondataavailable = async (e) => {
        if (e.data && e.data.size > 0) {
          audioChunks.push(e.data);
          // Send 8-second slice to server
          const text = await sendChunkToSTT(e.data);
          if (text) {
            accumulatedTranscriptRef.current = (
              accumulatedTranscriptRef.current + ' ' + text
            ).trim();
            setLiveTranscript(accumulatedTranscriptRef.current);
          }
        }
      };

      // Slice every 8000ms
      mediaRecorder.start(8000);
    } catch (err) {
      console.error('MediaRecorder fallback setup failed:', err);
      setErrorMessage('Unable to record audio on this browser. Please type your query.');
      stopAllMedia();
    }
  };

  const handleStopRecording = async () => {
    setIsProcessing(true);
    const finalAccumulated = accumulatedTranscriptRef.current || liveTranscript;

    // If using MediaRecorder fallback, finalize recording and gather any remaining audio
    if (!usingWebSpeechRef.current && mediaRecorderRef.current && streamRef.current) {
      try {
        const recorder = mediaRecorderRef.current;
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
      } catch {
        // ignore
      }
    }

    stopAllMedia();
    setIsProcessing(false);

    // Hand off transcript to parent Review view
    if (finalAccumulated.trim()) {
      onTranscriptComplete(finalAccumulated.trim());
    } else {
      setErrorMessage('No speech detected. Please speak clearly or write your question below.');
    }
  };

  // Auto start if ?voice=1 parameter is present
  useEffect(() => {
    if (autoStart && !isRecording) {
      startRecording();
    }
  }, [autoStart]);

  // Format time mm:ss
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
  };

  return (
    <div className="w-full flex flex-col items-center text-center">
      {/* Mic Button & Pulse Visualizer */}
      <div className="relative flex items-center justify-center mb-6">
        {/* Subtle ripple rings when recording */}
        {isRecording && (
          <>
            <div
              className="absolute rounded-full border border-bronze/30 pointer-events-none transition-all duration-300"
              style={{
                width: `${56 + volumeLevel * 48}px`,
                height: `${56 + volumeLevel * 48}px`,
                opacity: 0.4 + volumeLevel * 0.6,
              }}
            />
            <div
              className="absolute rounded-full border border-bronze/15 pointer-events-none transition-all duration-500"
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
              ? 'bg-bronze text-on-accent shadow-lift scale-105'
              : 'border border-bronze bg-paper text-bronze-deep hover:bg-bronze/10 active:scale-95'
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
              strokeWidth="1.8"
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
              <span className="font-medium tracking-wide">{i18n.listening}</span>
              <span className="text-muted font-mono text-xs">
                {formatTime(elapsedSeconds)} / 5:00
              </span>
            </div>

            {/* Audio level meter bars */}
            <div className="flex items-center space-x-1 h-3 mt-1" aria-hidden="true">
              {[0.4, 0.7, 1.0, 0.8, 0.5, 0.9, 0.6].map((multiplier, idx) => {
                const height = Math.max(3, Math.min(16, volumeLevel * 20 * multiplier));
                return (
                  <div
                    key={idx}
                    className="w-1 bg-bronze rounded-full transition-all duration-75"
                    style={{ height: `${height}px` }}
                  />
                );
              })}
            </div>
          </div>
        ) : isProcessing ? (
          <div className="flex items-center space-x-2 text-sm text-bronze-deep">
            <svg
              className="nl-spin h-4 w-4 text-bronze-deep"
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
          <p className="text-sm font-medium text-bronze-deep">{i18n.tapToSpeak}</p>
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
