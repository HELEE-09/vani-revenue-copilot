import { createContext, useCallback, useContext, useMemo, useReducer, type ReactNode } from "react";

import {
  composeEnglish,
  computeClarifications,
  dayName,
  fmtTime,
  isMissingValue,
  isNoisy,
  parseCommand,
  parseFieldValue,
  resolveMeetingDate,
} from "./parser";
import { TIER_PRICE, dealValue, formatINR } from "./pricing";
import { makeSeedDeals } from "./seed";
import type {
  Actions,
  Clarification,
  Deal,
  Entities,
  EntityField,
  Meeting,
  ParseResult,
  Proposal,
} from "./types";

export type Tab = "pipeline" | "proposal" | "meetings";
export type PipelineView = "board" | "table";
export type CommandSource = "voice" | "typed" | "demo";

export interface Snapshot {
  deals: Deal[];
  proposals: Proposal[];
  meetings: Meeting[];
}

export interface ActiveCommand {
  id: string;
  seq: number;
  raw: string;
  confidence: number;
  source: CommandSource;
  parse: ParseResult;
  entities: Entities;
  actions: Actions;
  resolved: Partial<Record<EntityField, boolean>>;
  confirmed: boolean;
  status: "held" | "applied" | "unknown";
  /** State before this command ran; edits re-apply from here so corrections never double-count. */
  baseline: Snapshot;
}

export interface AuditState {
  minValue: number;
  stalledOnly: boolean;
  stalledDays: number;
  ids: string[];
  total: number;
  nudged: null | "whatsapp" | "email";
}

export interface Summary {
  text: string;
  kind: "success" | "draft" | "audit";
  links: Tab[];
}

export interface VaniState extends Snapshot {
  command: ActiveCommand | null;
  audit: AuditState | null;
  seq: number;
  tab: Tab;
  view: PipelineView;
  flash: Record<Tab, boolean>;
  summary: Summary | null;
  signal: { kind: "success" | "warn"; n: number };
  selectedProposalId: string | null;
}

export type VaniAction =
  | { type: "submit"; raw: string; confidence: number; source: CommandSource; now: number }
  | { type: "edit"; field: EntityField; raw: string; now: number }
  | { type: "confirm"; now: number }
  | { type: "tab"; tab: Tab }
  | { type: "view"; view: PipelineView }
  | { type: "selectProposal"; id: string }
  | { type: "nudge"; channel: "whatsapp" | "email" }
  | { type: "clearAudit" }
  | { type: "dismissSummary" }
  | { type: "reset" };

export function initialState(): VaniState {
  return {
    deals: makeSeedDeals(),
    proposals: [],
    meetings: [],
    command: null,
    audit: null,
    seq: 0,
    tab: "pipeline",
    view: "board",
    flash: { pipeline: false, proposal: false, meetings: false },
    summary: null,
    signal: { kind: "success", n: 0 },
    selectedProposalId: null,
  };
}

export function clarificationsFor(cmd: ActiveCommand): Clarification[] {
  return computeClarifications(cmd, cmd.baseline.deals);
}

export function needsHold(cmd: ActiveCommand) {
  if (cmd.parse.intent !== "deal_update") return false;
  if (!cmd.entities.client) return true;
  return (isNoisy(cmd.confidence, cmd.parse) || isMissingValue(cmd.parse, cmd.entities)) && !cmd.confirmed;
}

export function englishFor(cmd: ActiveCommand) {
  return composeEnglish(cmd.parse, cmd.entities, cmd.actions, cmd.confidence);
}

function stamp(d: Date) {
  return d.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

function applyDeal(state: VaniState, cmd: ActiveCommand, now: number): VaniState {
  const base = cmd.baseline;
  const e = cmd.entities;
  if (!e.client) return state;
  const open = clarificationsFor(cmd);
  const discountOpen = open.some((c) => c.field === "discount");

  const existing = e.dealId ? base.deals.find((d) => d.id === e.dealId) : undefined;
  const dealId = existing?.id ?? `deal-${cmd.id}`;
  const tier = e.tier ?? existing?.tier ?? "Pro";
  const discount = e.discount ?? existing?.discount ?? 0;
  let units = e.units ?? existing?.units ?? 0;
  let unitPrice = TIER_PRICE[tier];
  let value: number;
  if (e.amount !== undefined) {
    if (units <= 0) units = 1;
    unitPrice = Math.round(e.amount / (units * (1 - discount / 100) || 1));
    value = e.amount;
  } else if (units > 0) {
    value = dealValue(units, tier, discount);
  } else {
    value = existing?.value ?? 0;
  }

  const nowDate = new Date(now);
  const meetingAt = cmd.actions.meeting && e.day ? resolveMeetingDate(e.day, e.time, nowDate) : null;
  const dayLabel = e.day ? dayName(e.day) : "";
  const timeLabel = e.time ? fmtTime(e.time) : "";
  const city = e.city ?? existing?.city ?? "—";
  const contact = existing?.contact ?? "Primary contact";

  const noteParts = [
    e.city && cmd.parse.meta.mentionsMet ? `Visited in ${e.city}.` : "",
    `${units} × ${tier} at ${discount}% discount (${formatINR(value)} + GST).`,
    cmd.actions.proposal ? (discountOpen ? "SOW drafted — discount to be confirmed." : "Proposal & SOW drafted.") : "",
    cmd.actions.meeting
      ? `Next meeting: ${dayLabel || "day TBD"}${timeLabel ? `, ${timeLabel}` : " (time TBD)"}.`
      : "",
  ].filter(Boolean);

  const deal: Deal = {
    id: dealId,
    client: e.client,
    city,
    contact,
    owner: existing?.owner ?? "You",
    stage: cmd.actions.proposal
      ? existing?.stage === "Won"
        ? "Won"
        : "Proposal Sent"
      : (existing?.stage ?? "Qualified"),
    tier,
    units,
    discount,
    value,
    daysSinceActivity: 0,
    touchedBy: cmd.id,
    notes: [{ id: cmd.id, text: noteParts.join(" "), label: stamp(nowDate) }, ...(existing?.notes ?? [])],
  };
  const deals = existing ? base.deals.map((d) => (d.id === dealId ? deal : d)) : [deal, ...base.deals];

  let proposals = base.proposals;
  let proposalId: string | null = state.selectedProposalId;
  if (cmd.actions.proposal) {
    const p: Proposal = {
      id: `prop-${cmd.id}`,
      dealId,
      client: e.client,
      city,
      contact,
      tier,
      units,
      unitPrice,
      discount,
      status: discountOpen ? "Draft" : "Ready",
      number: `VO/26-27/${String(cmd.seq + 40).padStart(4, "0")}`,
      issuedISO: nowDate.toISOString(),
      commandId: cmd.id,
    };
    proposals = [p, ...base.proposals];
    proposalId = p.id;
  }

  let meetings = base.meetings;
  if (meetingAt) {
    const agenda = [
      `Walk through the ${tier} tier proposal for ${units} units (${formatINR(value)})`,
      discount > 0 ? `Confirm ${discount}% discount and payment terms` : "Confirm pricing and payment terms",
      "Review SOW scope, rollout timeline and onboarding",
      "Agree on PO issuance and next steps",
    ];
    const m: Meeting = {
      id: `mtg-${cmd.id}`,
      dealId,
      client: e.client,
      city,
      startISO: meetingAt.toISOString(),
      hasTime: !!e.time,
      dayLabel,
      timeLabel,
      agenda,
      attendees: [`${contact} (${e.client})`, "You — Field Sales"],
      location: `${e.client} office, ${city}`,
      status: e.time ? "Confirmed" : "Tentative",
      commandId: cmd.id,
    };
    meetings = [m, ...base.meetings];
  }

  const parts = [`Updated ${e.client}: ${formatINR(value)}`];
  if (cmd.actions.proposal) parts.push(discountOpen ? "SOW draft awaiting discount confirmation" : "Proposal & SOW ready");
  if (meetingAt) parts.push(e.time ? `Meeting booked for ${dayLabel} ${timeLabel}` : `Meeting pencilled for ${dayLabel} — pick a time`);
  else if (cmd.actions.meeting) parts.push("Meeting needs a day");

  const links: Tab[] = [];
  if (cmd.actions.proposal) links.push("proposal");
  if (meetingAt) links.push("meetings");

  return {
    ...state,
    deals,
    proposals,
    meetings,
    audit: null,
    command: { ...cmd, status: "applied" },
    summary: { text: parts.join(", "), kind: open.length ? "draft" : "success", links },
    signal: { kind: "success", n: state.signal.n + 1 },
    selectedProposalId: proposalId,
    view: "board",
    flash: {
      pipeline: state.tab !== "pipeline",
      proposal: cmd.actions.proposal && state.tab !== "proposal",
      meetings: !!meetingAt && state.tab !== "meetings",
    },
  };
}

function runAudit(state: VaniState, cmd: ActiveCommand): VaniState {
  const minValue = cmd.entities.amount ?? 0;
  const stalledOnly = cmd.parse.audit?.stalledOnly ?? false;
  const stalledDays = cmd.parse.audit?.stalledDays ?? 7;
  const matches = state.deals.filter(
    (d) => d.stage !== "Won" && d.value > minValue && (!stalledOnly || d.daysSinceActivity >= stalledDays),
  );
  const total = matches.reduce((s, d) => s + d.value, 0);
  const text = matches.length
    ? `${matches.length} deal${matches.length === 1 ? "" : "s"} totaling ${formatINR(total)} need${matches.length === 1 ? "s" : ""} follow-up`
    : "No deals match — the pipeline looks healthy";
  return {
    ...state,
    command: { ...cmd, status: "applied" },
    audit: { minValue, stalledOnly, stalledDays, ids: matches.map((d) => d.id), total, nudged: null },
    tab: "pipeline",
    view: "table",
    summary: { text, kind: "audit", links: [] },
    signal: { kind: "success", n: state.signal.n + 1 },
    flash: { ...state.flash, pipeline: false },
  };
}

function settle(state: VaniState, cmd: ActiveCommand, now: number): VaniState {
  if (cmd.parse.intent === "pipeline_audit") return runAudit(state, cmd);
  if (cmd.parse.intent === "unknown") {
    return { ...state, command: { ...cmd, status: "unknown" }, summary: null, signal: { kind: "warn", n: state.signal.n + 1 } };
  }
  if (needsHold(cmd)) {
    const wasHeld = state.command?.id === cmd.id && state.command.status === "held";
    return {
      ...state,
      ...cmd.baseline,
      command: { ...cmd, status: "held" },
      summary: null,
      signal: wasHeld ? state.signal : { kind: "warn", n: state.signal.n + 1 },
    };
  }
  return applyDeal(state, cmd, now);
}

function editCommand(state: VaniState, field: EntityField, raw: string, now: number): VaniState {
  const cmd = state.command;
  if (!cmd) return state;
  const patch = parseFieldValue(field, raw, cmd.baseline.deals);
  if (!patch) return state;
  const entities = { ...cmd.entities, ...patch };
  const actions = { ...cmd.actions };
  if (field === "day" || field === "time") actions.meeting = true;
  if (field === "units" || field === "tier" || field === "discount") actions.proposal = true;
  const next: ActiveCommand = {
    ...cmd,
    entities,
    actions,
    resolved: { ...cmd.resolved, [field]: true },
  };
  return settle(state, next, now);
}

export function vaniReducer(state: VaniState, action: VaniAction): VaniState {
  switch (action.type) {
    case "submit": {
      const raw = action.raw.trim();
      if (!raw) return state;
      // A short spoken/typed answer to an open clarification ("15 percent", "4 PM") fills that field.
      if (state.command) {
        const open = clarificationsFor(state.command);
        const probe = parseCommand(raw, state.deals);
        if (open.length && probe.intent !== "pipeline_audit" && !probe.entities.client) {
          for (const c of open) {
            if (c.field === "client") continue;
            if (parseFieldValue(c.field, raw, state.deals) && raw.split(/\s+/).length <= 5) {
              return editCommand(state, c.field, raw, action.now);
            }
          }
        }
      }
      const seq = state.seq + 1;
      const parse = parseCommand(raw, state.deals);
      const cmd: ActiveCommand = {
        id: `c${seq}`,
        seq,
        raw,
        confidence: action.confidence,
        source: action.source,
        parse,
        entities: { ...parse.entities },
        actions: { ...parse.actions },
        resolved: {},
        confirmed: false,
        status: "held",
        baseline: { deals: state.deals, proposals: state.proposals, meetings: state.meetings },
      };
      return settle({ ...state, seq, summary: null }, cmd, action.now);
    }
    case "edit":
      return editCommand(state, action.field, action.raw, action.now);
    case "confirm": {
      if (!state.command) return state;
      return settle(state, { ...state.command, confirmed: true }, action.now);
    }
    case "tab":
      return { ...state, tab: action.tab, flash: { ...state.flash, [action.tab]: false } };
    case "view":
      return { ...state, view: action.view };
    case "selectProposal":
      return { ...state, selectedProposalId: action.id };
    case "nudge": {
      if (!state.audit) return state;
      const ids = new Set(state.audit.ids);
      return {
        ...state,
        audit: { ...state.audit, nudged: action.channel },
        deals: state.deals.map((d) => (ids.has(d.id) ? { ...d, nudged: action.channel } : d)),
      };
    }
    case "clearAudit":
      return { ...state, audit: null, view: "board", summary: state.summary?.kind === "audit" ? null : state.summary };
    case "dismissSummary":
      return { ...state, summary: null };
    case "reset":
      return initialState();
  }
}

interface VaniContextValue {
  state: VaniState;
  dispatch: React.Dispatch<VaniAction>;
  run: (raw: string, confidence: number, source: CommandSource) => void;
  edit: (field: EntityField, raw: string) => void;
}

const VaniContext = createContext<VaniContextValue | null>(null);

export function VaniProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(vaniReducer, undefined, initialState);
  const run = useCallback(
    (raw: string, confidence: number, source: CommandSource) =>
      dispatch({ type: "submit", raw, confidence, source, now: Date.now() }),
    [],
  );
  const edit = useCallback(
    (field: EntityField, raw: string) => dispatch({ type: "edit", field, raw, now: Date.now() }),
    [],
  );
  const value = useMemo(() => ({ state, dispatch, run, edit }), [state, run, edit]);
  return <VaniContext.Provider value={value}>{children}</VaniContext.Provider>;
}

export function useVani() {
  const ctx = useContext(VaniContext);
  if (!ctx) throw new Error("useVani must be used inside VaniProvider");
  return ctx;
}
