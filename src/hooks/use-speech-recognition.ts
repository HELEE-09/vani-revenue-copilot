import { useCallback, useEffect, useRef, useState } from "react";

interface RecognitionAlternative {
  transcript: string;
  confidence: number;
}
interface RecognitionResult {
  isFinal: boolean;
  0: RecognitionAlternative;
}
interface RecognitionEvent {
  resultIndex: number;
  results: ArrayLike<RecognitionResult>;
}
interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
type RecognitionCtor = new () => Recognition;

function getCtor(): RecognitionCtor | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

interface Options {
  lang: string;
  onFinal: (text: string, confidence: number) => void;
  onError?: (code: string) => void;
}

/** Browser Web Speech API wrapper with live interim text and averaged confidence. */
export function useSpeechRecognition({ lang, onFinal, onError }: Options) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [supported, setSupported] = useState(false);
  const recRef = useRef<Recognition | null>(null);
  const finalRef = useRef(onFinal);
  const errorRef = useRef(onError);
  finalRef.current = onFinal;
  errorRef.current = onError;

  useEffect(() => {
    setSupported(!!getCtor());
    return () => recRef.current?.abort();
  }, []);

  const start = useCallback(() => {
    const Ctor = getCtor();
    if (!Ctor) return;
    recRef.current?.abort();
    const rec = new Ctor();
    rec.lang = lang;
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    let finalText = "";
    const confs: number[] = [];
    rec.onresult = (e) => {
      let live = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) {
          finalText += r[0].transcript;
          confs.push(r[0].confidence);
        } else live += r[0].transcript;
      }
      setInterim(`${finalText}${live}`);
    };
    rec.onerror = (e) => errorRef.current?.(e.error);
    rec.onend = () => {
      setListening(false);
      setInterim("");
      const text = finalText.trim();
      if (text) {
        const valid = confs.filter((c) => c > 0);
        const conf = valid.length ? valid.reduce((a, b) => a + b, 0) / valid.length : 0.9;
        finalRef.current(text, conf);
      }
    };
    try {
      rec.start();
      recRef.current = rec;
      setListening(true);
    } catch {
      errorRef.current?.("start-failed");
    }
  }, [lang]);

  const stop = useCallback(() => recRef.current?.stop(), []);

  return { listening, interim, supported, start, stop };
}
