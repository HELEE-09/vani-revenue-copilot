export type Stage = "Lead" | "Qualified" | "Proposal Sent" | "Negotiation" | "Won";
export const STAGES: Stage[] = ["Lead", "Qualified", "Proposal Sent", "Negotiation", "Won"];

export type Tier = "Starter" | "Pro" | "Enterprise";
export const TIERS: Tier[] = ["Starter", "Pro", "Enterprise"];

export interface DealNote {
  id: string;
  text: string;
  label: string;
}

export interface Deal {
  id: string;
  client: string;
  city: string;
  contact: string;
  owner: string;
  stage: Stage;
  tier: Tier;
  units: number;
  discount: number;
  /** Net deal value in ₹ after discount, before GST. */
  value: number;
  daysSinceActivity: number;
  notes: DealNote[];
  touchedBy?: string;
  nudged?: "whatsapp" | "email";
}

export interface Proposal {
  id: string;
  dealId: string;
  client: string;
  city: string;
  contact: string;
  tier: Tier;
  units: number;
  unitPrice: number;
  discount: number;
  status: "Ready" | "Draft";
  number: string;
  issuedISO: string;
  commandId: string;
}

export interface Meeting {
  id: string;
  dealId: string;
  client: string;
  city: string;
  startISO: string;
  hasTime: boolean;
  dayLabel: string;
  timeLabel: string;
  agenda: string[];
  attendees: string[];
  location: string;
  status: "Confirmed" | "Tentative";
  commandId: string;
}

export type DaySpec = { kind: "weekday"; dow: number } | { kind: "tomorrow" } | { kind: "today" };

export interface TimeOfDay {
  h: number;
  m: number;
}

export interface Entities {
  client?: string;
  dealId?: string;
  isNewClient?: boolean;
  city?: string;
  units?: number;
  tier?: Tier;
  discount?: number;
  amount?: number;
  day?: DaySpec;
  time?: TimeOfDay;
}

export type EntityField = "client" | "city" | "units" | "tier" | "discount" | "amount" | "day" | "time";

export interface Actions {
  proposal: boolean;
  explicitProposal: boolean;
  meeting: boolean;
  notes: boolean;
}

export type Intent = "deal_update" | "pipeline_audit" | "unknown";

export type LanguageCode = "en" | "hinglish" | "hi" | "gujlish" | "gu" | "tanglish" | "ta";

export interface LanguageInfo {
  code: LanguageCode;
  label: string;
  codeSwitched: boolean;
}

export interface ParseResult {
  raw: string;
  /** Lower-cased, transliterated, digit-normalised text used for extraction. */
  text: string;
  language: LanguageInfo;
  intent: Intent;
  entities: Entities;
  actions: Actions;
  audit?: { stalledOnly: boolean; stalledDays: number };
  meta: { discountFromWord: boolean; heardAs?: string; noiseMarkers: boolean; mentionsMet: boolean };
}

export interface Clarification {
  field: EntityField;
  question: string;
  options: { label: string; value: string }[];
}
