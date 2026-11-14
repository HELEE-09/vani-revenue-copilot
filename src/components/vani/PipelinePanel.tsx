import { toast } from "sonner";
import { Clock, Columns3, Mail, MapPin, MessageCircle, Table2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatINR, formatLakh } from "@/lib/vani/pricing";
import { useVani } from "@/lib/vani/store";
import { STAGES, type Deal } from "@/lib/vani/types";
import { cn } from "@/lib/utils";

const STALLED_DAYS = 7;

function nudgeText(d: Deal) {
  return `Hi ${d.owner.split(" ")[0]}, ${d.client} (${formatINR(d.value)}) has had no activity for ${d.daysSinceActivity} days. Can you book a follow-up this week? — VaniOps`;
}

export function PipelinePanel() {
  const { state, dispatch } = useVani();
  const audit = state.audit;
  const matchIds = new Set(audit?.ids ?? []);

  return (
    <div className="space-y-4">
      {audit && <AuditCard />}

      <div className="flex items-center justify-between gap-3">
        <p className="eyebrow">CRM pipeline · {state.deals.length} deals</p>
        <div className="inline-flex rounded-full border bg-card p-0.5" role="group" aria-label="Pipeline view">
          {(
            [
              ["board", Columns3, "Board"],
              ["table", Table2, "Table"],
            ] as const
          ).map(([v, Icon, label]) => (
            <button
              key={v}
              type="button"
              aria-pressed={state.view === v}
              onClick={() => dispatch({ type: "view", view: v })}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition",
                state.view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-3.5" /> {label}
            </button>
          ))}
        </div>
      </div>

      {state.view === "board" ? <Board matchIds={matchIds} /> : <DealsTable matchIds={matchIds} />}
    </div>
  );
}

function Board({ matchIds }: { matchIds: Set<string> }) {
  const { state } = useVani();
  return (
    <div className="-mx-1 overflow-x-auto px-1 pb-2">
      <div className="flex min-w-max gap-3">
        {STAGES.map((stage) => {
          const deals = state.deals.filter((d) => d.stage === stage);
          const total = deals.reduce((s, d) => s + d.value, 0);
          return (
            <div key={stage} className="flex w-60 flex-col rounded-2xl bg-secondary/70 p-2.5">
              <div className="flex items-baseline justify-between px-1.5 pb-2">
                <p className="text-sm font-bold">
                  {stage} <span className="font-medium text-muted-foreground">{deals.length}</span>
                </p>
                <p className="font-mono text-xs text-muted-foreground">{total ? formatLakh(total) : "—"}</p>
              </div>
              <div className="flex min-h-24 flex-col gap-2">
                {deals.map((d) => (
                  <DealCard key={d.id} deal={d} match={matchIds.has(d.id)} dim={matchIds.size > 0 && !matchIds.has(d.id)} />
                ))}
                {deals.length === 0 && (
                  <p className="rounded-xl border border-dashed px-3 py-6 text-center text-xs text-muted-foreground">No deals</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DealCard({ deal, match, dim }: { deal: Deal; match: boolean; dim: boolean }) {
  const { state } = useVani();
  const justUpdated = !!deal.touchedBy && deal.touchedBy === state.command?.id;
  const stalled = deal.daysSinceActivity >= STALLED_DAYS;
  return (
    <article
      className={cn(
        "rise-in rounded-xl border bg-card p-3 shadow-sm transition",
        justUpdated && "deal-flash border-accent ring-2 ring-accent",
        match && "border-warning-strong bg-highlight ring-2 ring-warning-strong",
        dim && "opacity-45",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <h4 className="font-display text-[15px] font-bold leading-tight">{deal.client}</h4>
        {justUpdated && (
          <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-foreground">Just updated</span>
        )}
      </div>
      <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
        <MapPin className="size-3" /> {deal.city} · {deal.contact}
      </p>
      <p className="mt-2 font-mono text-lg font-semibold tabular">{formatINR(deal.value)}</p>
      <div className="mt-1 flex flex-wrap gap-1 text-[11px] font-semibold">
        <span className="rounded-md bg-primary-soft px-1.5 py-0.5 text-primary">
          {deal.tier} × {deal.units}
        </span>
        {deal.discount > 0 && <span className="rounded-md bg-accent/30 px-1.5 py-0.5">{deal.discount}% off</span>}
        {deal.nudged && <span className="rounded-md bg-success-soft px-1.5 py-0.5 text-success">Nudged</span>}
      </div>
      <p className={cn("mt-2 flex items-center gap-1 text-[11px]", stalled ? "font-semibold text-destructive" : "text-muted-foreground")}>
        <Clock className="size-3" />
        {deal.daysSinceActivity === 0 ? "Active today" : stalled ? `Stalled · ${deal.daysSinceActivity}d idle` : `${deal.daysSinceActivity}d ago`}
      </p>
      {deal.notes[0] && (
        <p className="mt-2 line-clamp-3 border-t pt-2 text-xs leading-snug text-muted-foreground">{deal.notes[0].text}</p>
      )}
    </article>
  );
}

function DealsTable({ matchIds }: { matchIds: Set<string> }) {
  const { state } = useVani();
  const rows = [...state.deals].sort((a, b) => Number(matchIds.has(b.id)) - Number(matchIds.has(a.id)) || b.value - a.value);
  return (
    <div className="overflow-x-auto rounded-2xl border bg-card shadow-card">
      <table className="w-full min-w-[640px] text-sm">
        <thead>
          <tr className="border-b bg-secondary/60 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
            <th className="px-4 py-2.5 font-bold">Client</th>
            <th className="px-3 py-2.5 font-bold">Stage</th>
            <th className="px-3 py-2.5 text-right font-bold">Value</th>
            <th className="px-3 py-2.5 text-right font-bold">Disc.</th>
            <th className="px-3 py-2.5 font-bold">Last activity</th>
            <th className="px-3 py-2.5 font-bold">Owner</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((d) => {
            const match = matchIds.has(d.id);
            const stalled = d.daysSinceActivity >= STALLED_DAYS;
            return (
              <tr
                key={d.id}
                className={cn(
                  "border-b last:border-0 transition",
                  match && "bg-highlight shadow-[inset_4px_0_0_var(--warning-strong)]",
                  matchIds.size > 0 && !match && "opacity-50",
                )}
              >
                <td className="px-4 py-3">
                  <p className="font-semibold">{d.client}</p>
                  <p className="text-xs text-muted-foreground">{d.city}</p>
                </td>
                <td className="px-3 py-3">
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold">{d.stage}</span>
                </td>
                <td className="px-3 py-3 text-right font-mono font-semibold tabular">{formatINR(d.value)}</td>
                <td className="px-3 py-3 text-right tabular">{d.discount}%</td>
                <td className={cn("px-3 py-3 text-xs", stalled ? "font-semibold text-destructive" : "text-muted-foreground")}>
                  {d.daysSinceActivity === 0 ? "Today" : `${d.daysSinceActivity} days ago`}
                  {stalled && " · stalled"}
                </td>
                <td className="px-3 py-3 text-xs">
                  {d.owner}
                  {d.nudged && <span className="ml-1 font-semibold text-success">✓ nudged</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function AuditCard() {
  const { state, dispatch } = useVani();
  const audit = state.audit!;
  const deals = state.deals.filter((d) => audit.ids.includes(d.id));
  const combined = deals.map(nudgeText).join("\n\n");

  const send = (channel: "whatsapp" | "email") => {
    dispatch({ type: "nudge", channel });
    toast.success(
      `${channel === "whatsapp" ? "WhatsApp" : "Email"} nudge sent to ${deals.map((d) => d.owner.split(" ")[0]).join(", ")}`,
    );
  };

  return (
    <section className="rise-in ink-panel rounded-3xl p-5 shadow-lift">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] opacity-75">Executive summary · Pipeline audit</p>
          <h3 className="mt-1 font-display text-2xl font-bold leading-tight sm:text-[26px]">{state.summary?.kind === "audit" ? state.summary.text : `${deals.length} deals need follow-up`}</h3>
          <p className="mt-1 text-sm opacity-80">
            {audit.minValue ? `Value over ${formatINR(audit.minValue)}` : "Any value"}
            {audit.stalledOnly && ` · No activity in ${audit.stalledDays}+ days`}
          </p>
        </div>
        <Button variant="inverse" size="icon" className="size-8 shrink-0 rounded-full" aria-label="Clear filter" onClick={() => dispatch({ type: "clearAudit" })}>
          <X />
        </Button>
      </div>

      {deals.length > 0 && (
        <>
          <ul className="mt-4 divide-y divide-primary-foreground/15 rounded-2xl bg-primary-foreground/10">
            {deals.map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <span className="min-w-0">
                  <span className="font-semibold">{d.client}</span>
                  <span className="opacity-70"> · {d.owner}</span>
                </span>
                <span className="flex shrink-0 items-center gap-3">
                  <span className="text-xs opacity-75">{d.daysSinceActivity}d idle</span>
                  <span className="font-mono font-semibold tabular">{formatINR(d.value)}</span>
                </span>
              </li>
            ))}
          </ul>

          {audit.nudged ? (
            <div className="mt-4 rounded-2xl bg-primary-foreground/10 p-3 text-sm">
              <p className="font-semibold">
                ✓ {audit.nudged === "whatsapp" ? "WhatsApp" : "Email"} nudges sent to {deals.length} owners
              </p>
              <p className="mt-1 text-xs opacity-80">“{nudgeText(deals[0])}”</p>
              <a
                className="mt-2 inline-block text-xs font-semibold text-accent underline underline-offset-2"
                href={
                  audit.nudged === "whatsapp"
                    ? `https://wa.me/?text=${encodeURIComponent(combined)}`
                    : `mailto:?subject=${encodeURIComponent("Follow-up needed on stalled deals")}&body=${encodeURIComponent(combined)}`
                }
                target="_blank"
                rel="noreferrer"
              >
                Open in {audit.nudged === "whatsapp" ? "WhatsApp" : "your email app"} →
              </a>
            </div>
          ) : (
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <Button variant="accent" className="h-11 flex-1 rounded-full" onClick={() => send("whatsapp")}>
                <MessageCircle /> Send WhatsApp Nudge
              </Button>
              <Button variant="inverse" className="h-11 flex-1 rounded-full" onClick={() => send("email")}>
                <Mail /> Send Email Nudge
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
