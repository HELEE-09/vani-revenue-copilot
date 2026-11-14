import { useEffect, useRef, useState } from "react";
import { AlertTriangle, BarChart3, FileSignature, Languages, Mic, SendHorizontal, Square, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import { DEMO_COMMANDS, EDGE_COMMANDS } from "@/lib/vani/demo";
import { useVani } from "@/lib/vani/store";
import { cn } from "@/lib/utils";

const LANGS = [
  { code: "en-IN", label: "English · Hinglish" },
  { code: "hi-IN", label: "हिन्दी Hindi" },
  { code: "gu-IN", label: "ગુજરાતી Gujarati" },
  { code: "ta-IN", label: "தமிழ் Tamil" },
];

const DEMO_ICONS = { english: FileSignature, hinglish: Languages, audit: BarChart3 } as const;

const MIC_ERRORS: Record<string, string> = {
  "no-speech": "Noisy environment or too quiet — I couldn't catch that. Move closer and tap again, or type below.",
  "audio-capture": "No microphone found. Type below, dictate with Wispr Flow, or tap a test command.",
  "not-allowed": "Microphone access is blocked. Allow it in your browser, or use the test commands below.",
  "service-not-allowed": "Microphone access is blocked. Allow it in your browser, or use the test commands below.",
  network: "Speech service unreachable on this network. Type below or tap a test command.",
  "start-failed": "Couldn't start listening. Try again in a moment.",
};

export function VoiceCommandCenter() {
  const { run } = useVani();
  const [lang, setLang] = useState("en-IN");
  const [draft, setDraft] = useState("");
  const [micIssue, setMicIssue] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const speech = useSpeechRecognition({
    lang,
    onFinal: (text, conf) => {
      setDraft("");
      run(text, conf, "voice");
    },
    onError: (code) => {
      if (code !== "aborted") setMicIssue(MIC_ERRORS[code] ?? "Something interrupted the mic. Tap to try again.");
    },
  });

  useEffect(() => {
    // Keep the bar focused on desktop so Wispr Flow / OS dictation lands here.
    if (window.matchMedia?.("(pointer: fine)").matches) inputRef.current?.focus();
  }, []);

  const submitDraft = () => {
    const t = draft.trim();
    if (!t) return;
    run(t, 1, "typed");
    setDraft("");
    inputRef.current?.focus();
  };

  const toggleMic = () => {
    setMicIssue(null);
    if (speech.listening) return speech.stop();
    if (!speech.supported) {
      setMicIssue("This browser can't listen directly. Type below, dictate with Wispr Flow, or tap a test command.");
      return;
    }
    speech.start();
  };

  return (
    <section className="overflow-hidden rounded-3xl border bg-card shadow-card">
      <div className="flex items-center justify-between gap-3 px-5 pt-5">
        <p className="eyebrow">Voice Command Center</p>
        <label className="sr-only" htmlFor="vani-lang">
          Speaking language
        </label>
        <select
          id="vani-lang"
          value={lang}
          onChange={(e) => setLang(e.target.value)}
          className="rounded-full border bg-background px-3 py-1.5 text-xs font-semibold text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {LANGS.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col items-center px-5 pb-6 pt-7 text-center">
        <button
          type="button"
          onClick={toggleMic}
          aria-pressed={speech.listening}
          aria-label={speech.listening ? "Stop listening" : "Tap to speak"}
          className="mic-button relative grid size-36 place-items-center rounded-full sm:size-40"
        >
          {speech.listening && (
            <>
              <span className="mic-ripple" />
              <span className="mic-ripple [animation-delay:0.8s]" />
            </>
          )}
          {speech.listening ? <Square className="size-11 fill-current" /> : <Mic className="size-14" strokeWidth={2.2} />}
        </button>
        <p className="mt-6 font-display text-2xl font-bold tracking-tight">
          {speech.listening ? "Listening… tap to stop" : "Tap to Speak"}
        </p>
        <div className="mt-1 h-6">
          {speech.listening ? (
            <div className="flex h-6 items-center gap-1" aria-hidden>
              {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                <span key={i} className="eq-bar h-full" style={{ animationDelay: `${i * 0.11}s` }} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">English · Hinglish · हिन्दी · ગુજરાતી · தமிழ் → clean English CRM</p>
          )}
        </div>
      </div>

      {micIssue && (
        <div role="alert" className="mx-5 mb-4 flex items-start gap-2 rounded-2xl border border-warning-strong bg-warning px-4 py-3 text-sm text-warning-foreground">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <span>{micIssue}</span>
        </div>
      )}

      <div className="px-5 pb-5">
        <label htmlFor="vani-input" className="eyebrow">
          Live transcript
        </label>
        <div
          className={cn(
            "mt-2 flex items-end gap-2 rounded-2xl border-2 bg-background p-2 transition-colors focus-within:border-primary",
            speech.listening && "border-accent",
          )}
        >
          <textarea
            id="vani-input"
            ref={inputRef}
            rows={2}
            value={speech.listening ? speech.interim : draft}
            readOnly={speech.listening}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submitDraft();
              }
            }}
            placeholder={speech.listening ? "Listening…" : "Speak, type, or dictate with Wispr Flow…"}
            className="min-h-14 flex-1 resize-none bg-transparent px-2 py-1.5 text-base leading-snug outline-none placeholder:text-muted-foreground"
          />
          <Button size="icon" onClick={submitDraft} disabled={!draft.trim() || speech.listening} aria-label="Run command" className="size-11 rounded-xl">
            <SendHorizontal />
          </Button>
        </div>
        <p className="mt-1.5 text-xs text-muted-foreground">Enter to run · Wispr Flow dictation types straight into this bar</p>
      </div>

      <div className="border-t bg-secondary/60 px-5 py-4">
        <p className="eyebrow">Test voice commands — no mic needed</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
          {DEMO_COMMANDS.map((c) => {
            const Icon = DEMO_ICONS[c.id as keyof typeof DEMO_ICONS];
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => run(c.text, c.confidence, "demo")}
                className="group flex items-start gap-3 rounded-2xl border bg-card p-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-primary hover:shadow-lift"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary group-hover:bg-accent group-hover:text-accent-foreground">
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold">{c.label}</span>
                  <span className="line-clamp-2 text-xs text-muted-foreground">“{c.text}”</span>
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <Sparkles className="size-3.5" /> Edge cases
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {EDGE_COMMANDS.map((c) => (
              <Button key={c.id} variant="chip" size="pill" onClick={() => run(c.text, c.confidence, "demo")}>
                {c.label}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
