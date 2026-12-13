import {useCallback, useEffect, useRef, useState} from 'react';
import type {RecordingState, SubtitleCue} from '../types/studio';
import {splitTranscriptIntoCues} from '../utils/subtitleRenderer';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function useSpeechSubtitles(options: {
  enabled: boolean;
  language: string;
  micEnabled: boolean;
  recordingState: RecordingState;
  maxLines?: number;
  getElapsedMs: () => number;
}) {
  const {enabled, language, micEnabled, recordingState, maxLines = 2, getElapsedMs} = options;
  const isSupported = Boolean(getSpeechRecognitionCtor());
  const wordsPerCue = Math.max(4, Math.min(18, Math.round(maxLines * 5)));
  const wordsPerCueRef = useRef(wordsPerCue);
  wordsPerCueRef.current = wordsPerCue;

  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [cues, setCues] = useState<SubtitleCue[]>([]);
  const [testListening, setTestListening] = useState(false);

  const cuesRef = useRef<SubtitleCue[]>([]);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const shouldBeActiveRef = useRef(false);
  const resultStartTimesRef = useRef<Map<number, number>>(new Map());
  const lastFinalizedTextRef = useRef<string>('');
  const getElapsedRef = useRef(getElapsedMs);
  getElapsedRef.current = getElapsedMs;

  const resetCues = useCallback(() => {
    cuesRef.current = [];
    setCues([]);
    setInterimText('');
    resultStartTimesRef.current.clear();
    lastFinalizedTextRef.current = '';
  }, []);

  const getCuesSnapshot = useCallback((): SubtitleCue[] => {
    return cuesRef.current.slice();
  }, []);

  const shouldListen =
    isSupported &&
    enabled &&
    micEnabled &&
    (recordingState === 'recording' || testListening);

  shouldBeActiveRef.current = shouldListen;

  useEffect(() => {
    if (recordingState !== 'idle' && testListening) {
      setTestListening(false);
    }
  }, [recordingState, testListening]);

  useEffect(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor || !shouldListen) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onend = null;
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
        recognitionRef.current = null;
      }
      setIsListening(false);
      if (recordingState === 'paused') {
        setInterimText('');
      }
      return;
    }

    let cancelled = false;
    let restartTimer: number | null = null;

    const startInstance = () => {
      if (cancelled || !shouldBeActiveRef.current) return;
      const rec = new Ctor();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = language;
      rec.maxAlternatives = 1;
      resultStartTimesRef.current.clear();

      rec.onstart = () => {
        if (cancelled) return;
        setIsListening(true);
        setSpeechError(null);
      };

      rec.onresult = (event) => {
        if (cancelled) return;
        const nowMs = getElapsedRef.current();
        let activeInterim = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          const transcript = res[0]?.transcript?.trim() || '';
          if (!transcript) continue;

          if (!resultStartTimesRef.current.has(i)) {
            resultStartTimesRef.current.set(i, nowMs);
          }

          if (res.isFinal) {
            const startMs = resultStartTimesRef.current.get(i) ?? Math.max(0, nowMs - 1400);
            resultStartTimesRef.current.delete(i);

            if (recordingState === 'recording') {
              const newCues = splitTranscriptIntoCues(
                transcript,
                startMs,
                nowMs,
                wordsPerCueRef.current
              );
              if (newCues.length > 0) {
                const updated = [...cuesRef.current, ...newCues];
                cuesRef.current = updated;
                setCues(updated);
              }
            }
            lastFinalizedTextRef.current = transcript;
          } else {
            activeInterim = activeInterim ? `${activeInterim} ${transcript}` : transcript;
          }
        }

        setInterimText(activeInterim);
      };

      rec.onerror = (ev) => {
        if (cancelled) return;
        if (ev.error === 'no-speech' || ev.error === 'aborted') {
          return;
        }
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
          setSpeechError(
            'El navegador bloqueó el dictado de voz. Verifica el permiso de micrófono.'
          );
          shouldBeActiveRef.current = false;
          setTestListening(false);
          return;
        }
        if (ev.error === 'network') {
          setSpeechError(
            'El reconocimiento de voz de Chrome requiere conexión activa para procesar el dictado.'
          );
        }
      };

      rec.onend = () => {
        if (cancelled) return;
        setIsListening(false);
        if (shouldBeActiveRef.current) {
          restartTimer = window.setTimeout(() => {
            startInstance();
          }, 180);
        }
      };

      recognitionRef.current = rec;
      try {
        rec.start();
      } catch {
        // ignore double-start errors
      }
    };

    startInstance();

    return () => {
      cancelled = true;
      if (restartTimer !== null) window.clearTimeout(restartTimer);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onend = null;
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
        recognitionRef.current = null;
      }
      setIsListening(false);
    };
  }, [shouldListen, language, recordingState]);

  const flushInterimOnStop = useCallback(
    (finalElapsedMs: number): SubtitleCue[] => {
      const pending = interimText.trim();
      if (pending) {
        const estimatedStart = Math.max(0, finalElapsedMs - Math.max(900, pending.length * 55));
        const extra = splitTranscriptIntoCues(
          pending,
          estimatedStart,
          finalElapsedMs,
          wordsPerCueRef.current
        );
        if (extra.length > 0) {
          const updated = [...cuesRef.current, ...extra];
          cuesRef.current = updated;
          setCues(updated);
        }
        setInterimText('');
      }
      return cuesRef.current.slice();
    },
    [interimText]
  );

  return {
    isSupported,
    isListening,
    interimText,
    speechError,
    setSpeechError,
    cues,
    testListening,
    setTestListening,
    resetCues,
    getCuesSnapshot,
    flushInterimOnStop,
  };
}
