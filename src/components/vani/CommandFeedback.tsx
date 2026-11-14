import { useState } from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowDown,
  BadgeIndianRupee,
  BarChart3,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileText,
  HelpCircle,
  Keyboard,
  Languages,
  Layers,
  MapPin,
  Mic,
  Package,
  Percent,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { speakSummary } from "@/lib/vani/chime";
import {
  dayName,
  fmtTime,
  isMissingValue,
  isNoisy,
  parseFieldValue,
} from "@/lib/vani/parser";
import { formatINR } from "@/lib/vani/pricing";
import { clarificationsFor, englishFor, useVani, type ActiveCommand } from "@/lib/vani/store";
import { TIERS, type EntityField } from "@/lib/vani/types";
import { cn } from "@/lib/utils";

import { EntityPill, type PillTone } from "./EntityPill";

export function CommandFeedback() {
  const { state } = useVani();
  const cmd = state.command;
  return (
    <div className="space-y-3" aria-live="polite">
      {state.summary && <SummaryBanner />}
      {cmd && cmd.status === "held" && cmd.entities.client && <NoiseBanner cmd={cmd} />}
      {cmd ? <TranscriptCard key={cmd.id} cmd={cmd} /> : <EmptyHint />}
    </div>
  );
}

function SummaryBanner() {
  const { state, dispatch } = useVani();
  const s = state.summary!;
  const styles = {
    success: "border-success/40 bg-success-soft",
    draft: "border-warning-strong bg-warning text-warning-foreground",
    audit: "border-primary/30 bg-primary-soft",
  }[s.kind];
  const Icon = s.kind === "audit" ? BarChart3 : s.kind === "draft" ? HelpCircle : CheckCircle2;
  return (
    <div className={cn("rise-in flex items-start gap-3 rounded-2xl border px-4 py-3.5 shadow-sm", styles)}>
      <Icon className={cn("mt-0.5 size-5 shrink-0", s.kind === "success" && "text-success", s.kind === "audit" && "text-primary")} />
      <div className="min-w-0 flex-1">
        <p className="eyebrow">{s.kind === "audit" ? "Pipeline audit" : s.kind === "draft" ? "Needs one quick check" : "Voice summary"}</p>
        <p className="mt-0.5 font-display text-base font-semibold leading-snug">{s.text}</p>
        {s.links.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {s.links.includes("proposal") && (
              <Button variant="chip" size="pill" onClick={() => dispatch({ type: "tab", tab: "proposal" })}>
                <FileText /> View SOW
              </Button>
            )}
            {s.links.includes("meetings") && (
              <Button variant="chip" size="pill" onClick={() => dispatch({ type: "tab", tab: "meetings" })}>
                <CalendarDays /> View invite
              </Button>
            )}
          </div>
        )}
      </div>
      <div className="flex shrink-0 gap-0.5">
        <Button variant="ghost" size="icon" className="size-8" aria-label="Read summary aloud" onClick={() => speakSummary(s.text)}>
          <Volume2 />
        </Button>
        <Button variant="ghost" size="icon" className="size-8" aria-label="Dismiss" onClick={() => dispatch({ type: "dismissSummary" })}>
          <X />
        </Button>
      </div>
    </div>
  );
}

function NoiseBanner({ cmd }: { cmd: ActiveCommand }) {
  const { dispatch, edit } = useVani();
  const [value, setValue] = useState("");
  const missing = isMissingValue(cmd.parse, cmd.entities);
  const noisy = isNoisy(cmd.confidence, cmd.parse);
  const e = cmd.entities;
  const caught = [
    e.city,
    e.tier && `${e.tier} tier`,
    e.units !== undefined && `${e.units} units`,
    e.discount !== undefined && `${e.discount}% off`,
    e.day && `${dayName(e.day)}${e.time ? ` ${fmtTime(e.time)}` : ""}`,
  ].filter(Boolean) as string[];

  const addAndConfirm = () => {
    const v = value.trim();
    if (v) {
      const isUnits = /unit|pcs|seat|licen/i.test(v) || (/^\d+$/.test(v) && Number(v) < 1000);
      const field: EntityField = isUnits ? "units" : "amount";
      if (!parseFieldValue(field, v, cmd.baseline.deals)) {
        toast.error("Try “50 units” or “₹2.5 lakh”.");
        return;
      }
      edit(field, v);
    }
    dispatch({ type: "confirm", now: Date.now() });
    setValue("");
  };

  return (
    <div role="alert" className="rise-in rounded-2xl border-2 border-warning-strong bg-warning p-4 text-warning-foreground shadow-sm">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 size-5 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-base font-semibold leading-snug">
            {noisy ? "Noisy environment detected—caught partial update" : "Caught a partial update"} for {e.client}.{" "}
            {missing ? "Tap to add missing deal value or confirm?" : "Confirm before I update the CRM?"}
          </p>
          {caught.length > 0 && (
            <p className="mt-1.5 text-sm">
              <span className="font-semibold">Caught:</span> {caught.join(" · ")}
              {missing && (
                <>
                  {" "}
                  · <span className="font-semibold">Missing:</span> units or deal value
                </>
              )}
            </p>
          )}
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            {missing && (
              <input
                value={value}
                onChange={(ev) => setValue(ev.target.value)}
                onKeyDown={(ev) => ev.key === "Enter" && addAndConfirm()}
                placeholder="e.g. 50 units or ₹2.5 lakh"
                aria-label="Missing deal value"
                className="h-9 flex-1 rounded-full border border-warning-strong bg-card px-4 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            )}
            <Button variant="warning" className="rounded-full" onClick={addAndConfirm}>
              {value.trim() ? "Add & confirm" : "Confirm as heard"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function confidenceTone(c: number) {
  if (c >= 0.85) return { label: "High", cls: "bg-success" };
  if (c >= 0.65) return { label: "Fair", cls: "bg-warning-strong" };
  return { label: "Low", cls: "bg-destructive" };
}

function TranscriptCard({ cmd }: { cmd: ActiveCommand }) {
  const { state, edit } = useVani();
  const clar = clarificationsFor(cmd);
  const conf = confidenceTone(cmd.confidence);
  const english = englishFor(cmd);
  const SourceIcon = cmd.source === "voice" ? Mic : cmd.source === "typed" ? Keyboard : Sparkles;
  const isIndic = /[\u0900-\u0BFF]/.test(cmd.raw);

  const tryEdit = (field: EntityField) => (raw: string) => {
    if (!raw.trim()) return false;
    if (!parseFieldValue(field, raw, cmd.baseline.deals)) {
      toast.error("I couldn't read that value — try again.");
      return false;
    }
    edit(field, raw);
    return true;
  };

  return (
    <section className="rise-in rounded-3xl border bg-card p-5 shadow-card">
      <div className="flex flex-wrap items-center gap-2">
        <p className="eyebrow mr-auto">Transcript</p>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold",
            cmd.parse.language.codeSwitched ? "bg-accent text-accent-foreground" : "bg-secondary text-secondary-foreground",
          )}
        >
          <Languages className="size-3.5" /> {cmd.parse.language.label}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-secondary-foreground">
          <span className={cn("size-2 rounded-full", conf.cls)} />
          {conf.label} · {Math.round(cmd.confidence * 100)}%
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold capitalize text-secondary-foreground">
          <SourceIcon className="size-3.5" /> {cmd.source === "demo" ? "test" : cmd.source}
        </span>
      </div>

      <div className="mt-4 space-y-2">
        <div className="rounded-2xl bg-secondary/70 px-4 py-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Raw transcript</p>
          <p className={cn("mt-1 text-[15px] italic leading-relaxed", isIndic && "not-italic")}>“{cmd.raw}”</p>
        </div>
        <div className="flex justify-center text-muted-foreground" aria-hidden>
          <ArrowDown className="size-4" />
        </div>
        <div className="rounded-2xl border border-primary/25 bg-primary-soft px-4 py-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-primary">Clean English</p>
          <p className="mt-1 text-[15px] font-medium leading-relaxed">{english}</p>
        </div>
      </div>

      {cmd.parse.intent === "deal_update" && <DealPills cmd={cmd} tryEdit={tryEdit} />}
      {cmd.parse.intent === "pipeline_audit" && (
        <div className="mt-4">
          <p className="eyebrow">Filters · tap to fix</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <EntityPill
              label="Value over"
              icon={<BadgeIndianRupee />}
              tone={cmd.entities.amount ? "ok" : "missing"}
              value={cmd.entities.amount ? formatINR(cmd.entities.amount) : "Any"}
              editValue={cmd.entities.amount ? String(cmd.entities.amount) : ""}
              placeholder="2 lakh"
              onCommit={tryEdit("amount")}
            />
            {cmd.parse.audit?.stalledOnly && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary-soft px-3 py-1.5 text-sm">
                <Clock className="size-3.5 opacity-70" />
                <span className="text-[10px] font-bold uppercase tracking-wider opacity-70">Stalled</span>
                <span className="font-semibold">{cmd.parse.audit.stalledDays}+ days idle</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-sm font-semibold">
              {state.audit?.ids.length ?? 0} matches
            </span>
          </div>
        </div>
      )}

      {clar.length > 0 && (
        <div className="mt-4 space-y-2">
          {clar.map((c) => (
            <div key={c.field} className="rounded-2xl border-2 border-dashed border-warning-strong bg-highlight px-4 py-3">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <HelpCircle className="size-4 shrink-0 text-warning-foreground" /> {c.question}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {c.options.map((o) => (
                  <Button key={o.value} variant="accent" size="pill" onClick={() => edit(c.field, o.value)}>
                    {o.label}
                  </Button>
                ))}
                <span className="ml-1 text-xs text-muted-foreground">or just say it</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function DealPills({ cmd, tryEdit }: { cmd: ActiveCommand; tryEdit: (f: EntityField) => (raw: string) => boolean }) {
  const { state } = useVani();
  const e = cmd.entities;
  const clar = clarificationsFor(cmd);
  const isAmb = (f: EntityField) => clar.some((c) => c.field === f);
  const existing = e.dealId ? cmd.baseline.deals.find((d) => d.id === e.dealId) : undefined;
  const live = state.deals.find((d) => d.touchedBy === cmd.id);
  const tone = (spoken: boolean, f: EntityField, inferred: boolean): PillTone =>
    isAmb(f) ? "ambiguous" : spoken ? "ok" : inferred ? "inferred" : "missing";

  const units = e.units ?? existing?.units;
  const tier = e.tier ?? existing?.tier;
  const discount = e.discount ?? existing?.discount;
  const value = e.amount ?? live?.value;

  return (
    <div className="mt-4">
      <p className="eyebrow">Extracted entities · tap any pill to fix</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <EntityPill
          label="Client"
          icon={<Building2 />}
          tone={tone(!!e.client, "client", false)}
          value={e.client}
          hint={cmd.parse.meta.heardAs ? `heard “${cmd.parse.meta.heardAs}”` : e.isNewClient ? "new" : undefined}
          editValue={e.client ?? ""}
          placeholder="Client name"
          onCommit={tryEdit("client")}
        />
        <EntityPill
          label="City"
          icon={<MapPin />}
          tone={tone(!!e.city, "city", !!existing?.city)}
          value={e.city ?? existing?.city}
          editValue={e.city ?? existing?.city ?? ""}
          placeholder="Surat"
          onCommit={tryEdit("city")}
        />
        <EntityPill
          label="Units"
          icon={<Package />}
          tone={tone(e.units !== undefined, "units", units !== undefined)}
          value={units !== undefined ? String(units) : undefined}
          editValue={units !== undefined ? String(units) : ""}
          placeholder="50"
          onCommit={tryEdit("units")}
        />
        <EntityPill
          label="Tier"
          icon={<Layers />}
          tone={tone(!!e.tier, "tier", !!tier)}
          value={tier}
          editValue={tier ?? ""}
          options={TIERS}
          onCommit={tryEdit("tier")}
        />
        <EntityPill
          label="Discount"
          icon={<Percent />}
          tone={tone(e.discount !== undefined, "discount", discount !== undefined)}
          value={discount !== undefined ? `${discount}%` : undefined}
          editValue={discount !== undefined ? String(discount) : ""}
          placeholder="10"
          onCommit={tryEdit("discount")}
        />
        <EntityPill
          label="₹ Amount"
          icon={<BadgeIndianRupee />}
          tone={tone(e.amount !== undefined, "amount", value !== undefined)}
          value={value !== undefined ? formatINR(value) : undefined}
          hint={e.amount === undefined && value !== undefined ? "calc" : undefined}
          editValue={value !== undefined ? String(value) : ""}
          placeholder="2.5 lakh"
          onCommit={tryEdit("amount")}
        />
        {(cmd.actions.meeting || e.day) && (
          <>
            <EntityPill
              label="Date"
              icon={<CalendarDays />}
              tone={tone(!!e.day, "day", false)}
              value={e.day ? dayName(e.day) : undefined}
              editValue={e.day ? dayName(e.day) : ""}
              placeholder="Friday"
              onCommit={tryEdit("day")}
            />
            <EntityPill
              label="Time"
              icon={<Clock />}
              tone={tone(!!e.time, "time", false)}
              value={e.time ? fmtTime(e.time) : undefined}
              editValue={e.time ? fmtTime(e.time) : ""}
              placeholder="4 pm"
              onCommit={tryEdit("time")}
            />
          </>
        )}
      </div>
    </div>
  );
}

function EmptyHint() {
  return (
    <section className="rounded-3xl border border-dashed bg-card/60 p-5 text-sm text-muted-foreground">
      <p className="font-display text-base font-semibold text-foreground">Say it like you'd tell your manager.</p>
      <p className="mt-1">
        “Just met Mehta Traders in Surat, 50 Pro units at 10% off — draft the SOW and book Friday 4 PM.” I'll update the
        pipeline, write the SOW with GST, and book the meeting.
      </p>
    </section>
  );
}
