import { useEffect, useRef } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AudioLines, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { CommandFeedback } from "@/components/vani/CommandFeedback";
import { VoiceCommandCenter } from "@/components/vani/VoiceCommandCenter";
import { Workspace } from "@/components/vani/Workspace";
import { playChime } from "@/lib/vani/chime";
import { formatLakh } from "@/lib/vani/pricing";
import { VaniProvider, useVani } from "@/lib/vani/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "VaniOps — Voice-First RevOps Copilot for Indian B2B Sales" },
      {
        name: "description",
        content:
          "Speak in English, Hinglish, Hindi, Gujarati or Tamil — VaniOps updates your CRM, drafts GST-ready SOWs and books follow-up meetings.",
      },
      { property: "og:title", content: "VaniOps — Voice-First RevOps Copilot" },
      {
        property: "og:description",
        content: "Field sales voice notes become clean English CRM updates, SOWs with 18% GST, and booked meetings.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <VaniProvider>
      <AppShell />
    </VaniProvider>
  );
}

function AppShell() {
  const { state, dispatch } = useVani();
  const lastSignal = useRef(0);

  useEffect(() => {
    if (state.signal.n === lastSignal.current) return;
    lastSignal.current = state.signal.n;
    if (state.signal.n > 0) playChime(state.signal.kind);
  }, [state.signal]);

  const open = state.deals.filter((d) => d.stage !== "Won").reduce((s, d) => s + d.value, 0);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="ink-panel grid size-9 place-items-center rounded-xl">
              <AudioLines className="size-5 text-accent" />
            </span>
            <div>
              <p className="font-display text-lg font-extrabold leading-none tracking-tight">VaniOps</p>
              <p className="text-[11px] text-muted-foreground">Voice-first RevOps copilot</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-xs sm:inline-flex">
              <span className="text-muted-foreground">Open pipeline</span>
              <span className="font-mono font-semibold tabular">{formatLakh(open)}</span>
            </span>
            <Button variant="ghost" size="sm" className="rounded-full" onClick={() => dispatch({ type: "reset" })}>
              <RotateCcw /> <span className="hidden sm:inline">Reset demo</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-5 px-4 py-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-6 lg:py-8">
        <div className="space-y-4">
          <VoiceCommandCenter />
          <CommandFeedback />
        </div>
        <div className="min-w-0">
          <Workspace />
        </div>
      </main>
    </div>
  );
}
