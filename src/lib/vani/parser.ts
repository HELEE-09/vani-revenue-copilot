import { formatINR } from "./pricing";
import type {
  Actions,
  Clarification,
  DaySpec,
  Deal,
  Entities,
  EntityField,
  LanguageInfo,
  ParseResult,
  Tier,
  TimeOfDay,
} from "./types";

/* ------------------------------------------------------------------ */
/* Normalisation                                                       */
/* ------------------------------------------------------------------ */

const NATIVE_MAP: [RegExp, string][] = [
  // Hindi (Devanagari)
  [/शुक्रवार/g, " friday "], [/सोमवार/g, " monday "], [/मंगलवार/g, " tuesday "], [/बुधवार/g, " wednesday "],
  [/गुरुवार/g, " thursday "], [/शनिवार/g, " saturday "], [/रविवार/g, " sunday "], [/कल/g, " tomorrow "],
  [/आज/g, " today "], [/मीटिंग/g, " meeting "], [/छूट|डिस्काउंट/g, " discount "], [/प्रतिशत|परसेंट/g, " percent "],
  [/बजे/g, " baje "], [/शाम/g, " shaam "], [/सुबह/g, " subah "], [/यूनिट/g, " units "], [/लाख/g, " lakh "],
  [/प्रपोजल|प्रस्ताव/g, " proposal "], [/मेहता/g, " mehta "], [/ट्रेडर्स/g, " traders "], [/फिक्स/g, " fix "],
  [/करो/g, " karo "], [/के साथ/g, " ke saath "], [/सूरत/g, " surat "],
  // Gujarati
  [/શુક્રવાર(?:ે)?/g, " friday "], [/સોમવાર(?:ે)?/g, " monday "], [/કાલે/g, " tomorrow "], [/મીટિંગ/g, " meeting "],
  [/ટકા/g, " percent "], [/ડિસ્કાઉન્ટ/g, " discount "], [/વાગ્યે/g, " vaage "], [/યુનિટ/g, " units "], [/લાખ/g, " lakh "],
  [/સાંજે/g, " saanje "], [/સવારે/g, " savare "],
  // Tamil
  [/வெள்ளி(?:க்கிழமை)?/g, " friday "], [/திங்கள்(?:கிழமை)?/g, " monday "], [/நாளை/g, " tomorrow "],
  [/மீட்டிங்|கூட்டம்/g, " meeting "], [/சதவீதம்/g, " percent "], [/தள்ளுபடி/g, " discount "], [/மணி/g, " mani "],
  [/யூனிட்/g, " units "], [/லட்சம்/g, " lakh "], [/மாலை/g, " maalai "], [/காலை/g, " kaalai "],
];

function toAsciiDigits(s: string) {
  return s
    .replace(/[\u0966-\u096F]/g, (c) => String(c.charCodeAt(0) - 0x966))
    .replace(/[\u0AE6-\u0AEF]/g, (c) => String(c.charCodeAt(0) - 0xae6))
    .replace(/[\u0BE6-\u0BEF]/g, (c) => String(c.charCodeAt(0) - 0xbe6));
}

const NUMBER_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70,
  eighty: 80, ninety: 90,
  // Hindi / Hinglish
  paanch: 5, panch: 5, das: 10, pandrah: 15, bees: 20, pachchis: 25, pachees: 25, tees: 30,
  chalis: 40, chaalis: 40, pachas: 50, pachaas: 50, sau: 100,
};
const TENS_WORDS = ["twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const ONES_WORDS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const DISCOUNT_WORD_RE =
  /\b(thirteen|thirty|fourteen|forty|fifteen|fifty|sixteen|sixty|seventeen|seventy|eighteen|eighty|nineteen|ninety|pandrah|pachas|pachaas|tees|chalis)\s*(%|percent|pratishat|takka)/;

function wordsToDigits(s: string) {
  let out = s.replace(
    new RegExp(`\\b(${TENS_WORDS.join("|")})[\\s-](${ONES_WORDS.join("|")})\\b`, "g"),
    (_, t: string, o: string) => String(NUMBER_WORDS[t] + NUMBER_WORDS[o]),
  );
  out = out.replace(new RegExp(`\\b(${Object.keys(NUMBER_WORDS).join("|")})\\b`, "g"), (w) =>
    String(NUMBER_WORDS[w]),
  );
  out = out.replace(/\b(\d+)\s+hundred\b/g, (_, n: string) => String(Number(n) * 100));
  return out;
}

export function normalise(raw: string) {
  let cased = toAsciiDigits(raw);
  for (const [re, rep] of NATIVE_MAP) cased = cased.replace(re, rep);
  const noiseMarkers = /\[[^\]]*\]/.test(cased);
  cased = cased.replace(/\[[^\]]*\]/g, " ").replace(/[–—]/g, " - ").replace(/\s+/g, " ").trim();
  let text = cased.toLowerCase().replace(/per cent/g, "percent").replace(/(\d),(?=\d)/g, "$1");
  const discountFromWord = DISCOUNT_WORD_RE.test(text);
  text = wordsToDigits(text);
  return { text, cased, noiseMarkers, discountFromWord };
}

/* ------------------------------------------------------------------ */
/* Language detection                                                  */
/* ------------------------------------------------------------------ */

const HINDI_WORDS = new Set([
  "ko", "hai", "hain", "karo", "karna", "kar", "dena", "dedo", "do", "ke", "ka", "ki", "mein", "se", "aur",
  "bhai", "ji", "kal", "parso", "baje", "chahiye", "nahi", "haan", "wala", "wale", "abhi", "zyada", "jyada",
  "milna", "milte", "bolo", "dikhao", "batao", "atke", "atka", "atki", "hua", "hue", "sab", "sabhi", "unko",
  "unhe", "mujhe", "shaam", "subah", "chhoot", "chhut", "bhejo", "banao", "likho", "saath", "hafte",
]);
const GUJARATI_WORDS = new Set([
  "che", "chhe", "kem", "aapo", "aapjo", "karjo", "nathi", "mate", "ne", "kale", "joie", "joiye", "rakho",
  "vaage", "vage", "shukravare", "somvare", "hatu", "thi", "saanje", "savare", "moklo", "banavo",
]);
const TAMIL_WORDS = new Set([
  "venum", "vendum", "pannunga", "pannu", "irukku", "naalai", "nalai", "sari", "seri", "enna", "vandhu",
  "kodunga", "ku", "mani", "illa", "konjam", "anuppu", "anupunga", "maalai", "kaalai",
]);

export function detectLanguage(raw: string): LanguageInfo {
  const hasDeva = /[\u0900-\u097F]/.test(raw);
  const hasGuj = /[\u0A80-\u0AFF]/.test(raw);
  const hasTam = /[\u0B80-\u0BFF]/.test(raw);
  const tokens = raw.toLowerCase().match(/[a-z']+/g) ?? [];
  let h = 0, g = 0, t = 0;
  for (const tok of tokens) {
    if (GUJARATI_WORDS.has(tok)) g++;
    else if (TAMIL_WORDS.has(tok)) t++;
    else if (HINDI_WORDS.has(tok) && tok !== "do") h++;
  }
  const latin = tokens.length - h - g - t;

  if (hasGuj) return latin >= 2 ? lang("gujlish") : lang("gu");
  if (hasTam) return latin >= 2 ? lang("tanglish") : lang("ta");
  if (hasDeva) return latin >= 2 ? lang("hinglish") : lang("hi");
  if (g >= 2 && g >= h) return lang("gujlish");
  if (t >= 2 && t >= h) return lang("tanglish");
  if (h >= 2) return lang("hinglish");
  return lang("en");
}

function lang(code: LanguageInfo["code"]): LanguageInfo {
  const labels: Record<LanguageInfo["code"], string> = {
    en: "Indian English",
    hinglish: "Hinglish → English",
    hi: "Hindi → English",
    gujlish: "Gujarati + English → English",
    gu: "Gujarati → English",
    tanglish: "Tanglish → English",
    ta: "Tamil → English",
  };
  return { code, label: labels[code], codeSwitched: code !== "en" };
}

/* ------------------------------------------------------------------ */
/* Entity extractors                                                   */
/* ------------------------------------------------------------------ */

const CITIES: [RegExp, string][] = [
  [/\bsurat\b/, "Surat"], [/\b(vadodara|baroda)\b/, "Vadodara"], [/\bahmedabad\b/, "Ahmedabad"],
  [/\brajkot\b/, "Rajkot"], [/\b(bengaluru|bangalore)\b/, "Bengaluru"], [/\b(mumbai|bombay)\b/, "Mumbai"],
  [/\bpune\b/, "Pune"], [/\b(delhi|new delhi)\b/, "Delhi"], [/\b(chennai|madras)\b/, "Chennai"],
  [/\bcoimbatore\b/, "Coimbatore"], [/\bhyderabad\b/, "Hyderabad"], [/\bjaipur\b/, "Jaipur"],
  [/\bindore\b/, "Indore"], [/\bkolkata\b/, "Kolkata"], [/\bludhiana\b/, "Ludhiana"], [/\bnoida\b/, "Noida"],
  [/\b(gurugram|gurgaon)\b/, "Gurugram"], [/\bmadurai\b/, "Madurai"], [/\bnashik\b/, "Nashik"],
];

export function parseCity(text: string) {
  for (const [re, name] of CITIES) if (re.test(text)) return name;
  return undefined;
}

export function parseTier(text: string): Tier | undefined {
  if (/\b(enterprise)\b/.test(text)) return "Enterprise";
  if (/\b(pro|professional)\b/.test(text)) return "Pro";
  if (/\b(starter|basic)\b/.test(text)) return "Starter";
  return undefined;
}

export function parseUnits(text: string) {
  const m =
    text.match(/\b(\d+)\s*(?:units?|pieces?|pcs|licen[cs]es?|seats?|nos|machines?)\b/) ??
    text.match(/\b(\d+)\s+(?:pro|starter|basic|enterprise)\s+(?:units?|seats?|licen[cs]es?|plan)\b/);
  return m ? Number(m[1]) : undefined;
}

export function parseDiscount(text: string) {
  const m =
    text.match(/\b(\d+(?:\.\d+)?)\s*(?:%|percent\b|pratishat\b|takka\b|taka\b)/) ??
    text.match(/\bdiscount\s+(?:of\s+)?(\d+(?:\.\d+)?)\b/);
  if (!m) return undefined;
  const n = Number(m[1]);
  return n >= 0 && n <= 100 ? n : undefined;
}

const MULT: Record<string, number> = { lakh: 1e5, lakhs: 1e5, lac: 1e5, lacs: 1e5, crore: 1e7, crores: 1e7, cr: 1e7, k: 1e3 };

export function parseAmount(text: string) {
  const m =
    text.match(/(?:₹|\brs\.?|\binr\b|\brupees?\b)\s*(\d+(?:\.\d+)?)\s*(lakhs?|lacs?|crores?|cr|k)?\b/) ??
    text.match(/\b(\d+(?:\.\d+)?)\s*(lakhs?|lacs?|crores?|cr|k)\b/);
  if (!m) return undefined;
  const n = Number(m[1]) * (m[2] ? MULT[m[2]] : 1);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : undefined;
}

const DAY_PATTERNS: [RegExp, DaySpec][] = [
  [/\b(sunday|ravivar|raviwar|itvaar|ravivare|gnayiru|nyayiru)\b/, { kind: "weekday", dow: 0 }],
  [/\b(monday|mon|somvar|somwar|somvare|thingal)\b/, { kind: "weekday", dow: 1 }],
  [/\b(tuesday|tues?|mangalvar|mangalwar|mangalvare|sevvai)\b/, { kind: "weekday", dow: 2 }],
  [/\b(wednesday|wed|budhvar|budhwar|budhvare|budhan)\b/, { kind: "weekday", dow: 3 }],
  [/\b(thursday|thurs?|guruvar|guruwar|guruvare|brihaspativar|viyazhan)\b/, { kind: "weekday", dow: 4 }],
  [/\b(friday|fri|shukravar|shukrawar|shukravare|velli)\b/, { kind: "weekday", dow: 5 }],
  [/\b(saturday|sat|shanivar|shaniwar|shanivare|sani)\b/, { kind: "weekday", dow: 6 }],
  [/\b(tomorrow|tmrw|kal|kale|naalai|nalai)\b/, { kind: "tomorrow" }],
  [/\b(today|aaj|aaje|indru)\b/, { kind: "today" }],
];

export function parseDay(text: string): DaySpec | undefined {
  for (const [re, spec] of DAY_PATTERNS) if (re.test(text)) return spec;
  return undefined;
}

function inferMeridiem(h: number, text: string) {
  if (/\b(shaam|evening|raat|night|saanje|maalai|dopahar|afternoon)\b/.test(text)) return h < 12 ? h + 12 : h;
  if (/\b(subah|morning|savare|kaalai)\b/.test(text)) return h === 12 ? 0 : h;
  // Business-hours guess: 1–7 is afternoon/evening, 8–11 morning.
  return h <= 7 || h === 12 ? (h === 12 ? 12 : h + 12) : h;
}

export function parseTime(text: string): TimeOfDay | undefined {
  if (/\bnoon\b/.test(text)) return { h: 12, m: 0 };
  let m = text.match(/\b(\d{1,2})(?:[:.](\d{2}))?\s*(a\.?m\.?|p\.?m\.?)(?=\W|$)/);
  if (m) {
    let h = Number(m[1]);
    const min = m[2] ? Number(m[2]) : 0;
    if (h < 1 || h > 12 || min > 59) return undefined;
    const pm = m[3].startsWith("p");
    if (pm && h !== 12) h += 12;
    if (!pm && h === 12) h = 0;
    return { h, m: min };
  }
  m =
    text.match(/\b(\d{1,2})(?:[:.](\d{2}))?\s*(?:baje|vaage|vage|mani|o'?clock)\b/) ??
    text.match(/\bat\s+(\d{1,2})(?::(\d{2}))?\b(?!\s*(?:%|percent|units?|pcs|lakhs?|k\b))/);
  if (m) {
    const h = Number(m[1]);
    const min = m[2] ? Number(m[2]) : 0;
    if (h > 23 || min > 59) return undefined;
    return { h: h > 12 ? h : inferMeridiem(h, text), m: min };
  }
  return undefined;
}

/** Looser time reader for inline edits ("4", "16:30", "4 pm"). */
export function parseTimeLoose(text: string) {
  const t = text.toLowerCase().trim();
  const strict = parseTime(t);
  if (strict) return strict;
  const m = t.match(/^(\d{1,2})(?:[:.](\d{2}))?$/);
  if (!m) return undefined;
  const h = Number(m[1]);
  const min = m[2] ? Number(m[2]) : 0;
  if (h > 23 || min > 59) return undefined;
  return { h: h > 12 ? h : inferMeridiem(h, t), m: min };
}

/* ------------------------------------------------------------------ */
/* Client matching                                                     */
/* ------------------------------------------------------------------ */

const GENERIC = new Set(["traders", "textiles", "logistics", "kart", "industries", "enterprises", "steels"]);

function aliasesFor(name: string) {
  const lower = name.toLowerCase();
  const split = name.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  const first = split.split(/\s+/)[0];
  const set = new Set([lower, lower.replace(/\s+/g, ""), split]);
  if (!GENERIC.has(first) && first.length >= 4) set.add(first);
  return { aliases: [...set], key: first };
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function levenshtein(a: string, b: string) {
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

export function findDeal(text: string, deals: Deal[]): { deal: Deal; heardAs?: string } | undefined {
  for (const d of deals) {
    for (const a of aliasesFor(d.client).aliases) {
      if (new RegExp(`\\b${escapeRe(a)}\\b`).test(text)) return { deal: d };
    }
  }
  const tokens = text.match(/[a-z]+/g) ?? [];
  for (const d of deals) {
    const { key } = aliasesFor(d.client);
    if (key.length < 4) continue;
    for (const tok of tokens) {
      if (tok.length < 4 || tok === key || tok[0] !== key[0]) continue;
      if (Math.abs(tok.length - key.length) > 2) continue;
      if (levenshtein(tok, key) <= (key.length >= 6 ? 2 : 1)) return { deal: d, heardAs: tok };
    }
  }
  return undefined;
}

const NEW_CLIENT_RE =
  /\b(?:met|visited|meeting with|mila|mile|maliya)\s+(?:with\s+)?([A-Z][\w&'.-]*(?:\s+[A-Z][\w&'.-]*){0,3})/;

function findNewClient(cased: string) {
  const m = cased.match(NEW_CLIENT_RE);
  if (!m) return undefined;
  const words = m[1].split(/\s+/).filter((w) => !parseCity(w.toLowerCase()) && !parseDay(w.toLowerCase()));
  const name = words.join(" ").replace(/[.,]+$/, "");
  return name.length >= 2 ? name : undefined;
}

function titleCase(s: string) {
  return s.replace(/\s+/g, " ").trim().replace(/\b\w/g, (c) => c.toUpperCase());
}

/* ------------------------------------------------------------------ */
/* Command parser                                                      */
/* ------------------------------------------------------------------ */

const AUDIT_VERB = /\b(show|list|find|which|pull up|give me|dikhao|batao|kaunse|audit|filter)\b/;
const STUCK = /\b(stuck|stalled|stale|atke|atka|atki|slipping|inactive|no activity)\b/;

export function parseCommand(raw: string, deals: Deal[]): ParseResult {
  const { text, cased, noiseMarkers, discountFromWord } = normalise(raw);
  const language = detectLanguage(raw);
  const mentionsMet = /\b(met|visited|mila|mile|maliya)\b/.test(text);

  const isAudit = /\bdeals?\b/.test(text) && (AUDIT_VERB.test(text) || STUCK.test(text));
  if (isAudit) {
    return {
      raw, text, language, intent: "pipeline_audit",
      entities: { amount: parseAmount(text) },
      actions: { proposal: false, explicitProposal: false, meeting: false, notes: false },
      audit: { stalledOnly: STUCK.test(text), stalledDays: /\b(this month|is mahine)\b/.test(text) ? 30 : 7 },
      meta: { discountFromWord, noiseMarkers, mentionsMet },
    };
  }

  const entities: Entities = {
    city: parseCity(text),
    units: parseUnits(text),
    tier: parseTier(text),
    discount: parseDiscount(text),
    amount: parseAmount(text),
    day: parseDay(text),
    time: parseTime(text),
  };
  let heardAs: string | undefined;
  const match = findDeal(text, deals);
  if (match) {
    entities.client = match.deal.client;
    entities.dealId = match.deal.id;
    heardAs = match.heardAs;
  } else {
    const fresh = findNewClient(cased);
    if (fresh) {
      entities.client = fresh;
      entities.isNewClient = true;
    }
  }

  const explicitProposal = /\b(sow|proposal|quote|quotation|estimate|draft)\b/.test(text);
  const actions: Actions = {
    explicitProposal,
    proposal:
      explicitProposal ||
      entities.units !== undefined ||
      entities.tier !== undefined ||
      entities.discount !== undefined,
    meeting:
      /\b(meeting|schedule|call|demo|appointment|milte|milna|follow-?up)\b/.test(text) ||
      entities.day !== undefined,
    notes: true,
  };

  const hasAnything =
    entities.client !== undefined ||
    Object.entries(entities).some(([k, v]) => k !== "client" && v !== undefined);

  return {
    raw, text, language,
    intent: hasAnything ? "deal_update" : "unknown",
    entities, actions,
    meta: { discountFromWord, heardAs, noiseMarkers, mentionsMet },
  };
}

/* ------------------------------------------------------------------ */
/* Inline edits                                                        */
/* ------------------------------------------------------------------ */

export function parseFieldValue(field: EntityField, raw: string, deals: Deal[]): Partial<Entities> | null {
  const input = raw.trim();
  if (!input) return null;
  const { text } = normalise(input);
  switch (field) {
    case "client": {
      const m = findDeal(text, deals);
      if (m) return { client: m.deal.client, dealId: m.deal.id, isNewClient: false };
      return { client: titleCase(input), dealId: undefined, isNewClient: true };
    }
    case "city":
      return { city: parseCity(text) ?? titleCase(input) };
    case "units": {
      const n = Number(text.match(/\d+/)?.[0]);
      return n > 0 ? { units: n } : null;
    }
    case "tier": {
      const t = parseTier(text);
      return t ? { tier: t } : null;
    }
    case "discount": {
      const n = Number(text.match(/\d+(?:\.\d+)?/)?.[0]);
      return Number.isFinite(n) && n >= 0 && n <= 100 ? { discount: n } : null;
    }
    case "amount": {
      const a = parseAmount(text) ?? Number(text.replace(/[^\d.]/g, ""));
      return a > 0 ? { amount: Math.round(a) } : null;
    }
    case "day": {
      const d = parseDay(text);
      return d ? { day: d } : null;
    }
    case "time": {
      const t = parseTimeLoose(text);
      return t ? { time: t } : null;
    }
  }
}

/* ------------------------------------------------------------------ */
/* Clarifications & quality signals                                    */
/* ------------------------------------------------------------------ */

/** Commonly misheard discount pairs ("fifteen" vs "fifty"). */
export const DISCOUNT_CONFUSION: Record<number, number> = {
  13: 30, 30: 13, 14: 40, 40: 14, 15: 50, 50: 15, 16: 60, 60: 16, 17: 70, 70: 17, 18: 80, 80: 18, 19: 90, 90: 19,
};

export interface ClarificationInput {
  parse: ParseResult;
  entities: Entities;
  actions: Actions;
  confidence: number;
  resolved: Partial<Record<EntityField, boolean>>;
}

export function computeClarifications(c: ClarificationInput, deals: Deal[]): Clarification[] {
  if (c.parse.intent !== "deal_update") return [];
  const out: Clarification[] = [];
  const e = c.entities;
  if (!e.client) {
    out.push({
      field: "client",
      question: "Which client is this for?",
      options: deals.slice(0, 4).map((d) => ({ label: d.client, value: d.client })),
    });
  }
  if (e.discount !== undefined && !c.resolved.discount) {
    const alt = DISCOUNT_CONFUSION[e.discount];
    if (alt !== undefined && (c.parse.meta.discountFromWord || c.confidence < 0.85 || e.discount >= 30)) {
      const [a, b] = [e.discount, alt].sort((x, y) => x - y);
      out.push({
        field: "discount",
        question: `Did you mean ${a}% or ${b}% discount?`,
        options: [a, b].map((n) => ({ label: `${n}%`, value: String(n) })),
      });
    }
  }
  if (c.actions.meeting && !e.day && !c.resolved.day) {
    out.push({
      field: "day",
      question: "Which day should I book the meeting?",
      options: [
        { label: "Tomorrow", value: "tomorrow" },
        { label: "Friday", value: "friday" },
        { label: "Monday", value: "monday" },
      ],
    });
  }
  if (c.actions.meeting && e.day && !e.time && !c.resolved.time) {
    out.push({
      field: "time",
      question: `What time on ${dayName(e.day)}?`,
      options: [
        { label: "11:00 AM", value: "11 am" },
        { label: "4:00 PM", value: "4 pm" },
        { label: "6:00 PM", value: "6 pm" },
      ],
    });
  }
  return out;
}

export function isNoisy(confidence: number, parse: ParseResult) {
  return confidence < 0.65 || parse.meta.noiseMarkers;
}

export function isMissingValue(parse: ParseResult, e: Entities) {
  return (
    parse.intent === "deal_update" &&
    e.units === undefined &&
    e.amount === undefined &&
    (!!e.isNewClient || /\bunits?\b/.test(parse.text))
  );
}

/* ------------------------------------------------------------------ */
/* Formatting & clean English                                          */
/* ------------------------------------------------------------------ */

const DOW = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function dayName(d: DaySpec) {
  if (d.kind === "weekday") return DOW[d.dow];
  return d.kind === "tomorrow" ? "Tomorrow" : "Today";
}

export function fmtTime(t: TimeOfDay) {
  const h12 = t.h % 12 === 0 ? 12 : t.h % 12;
  return `${h12}:${String(t.m).padStart(2, "0")} ${t.h >= 12 ? "PM" : "AM"}`;
}

export function resolveMeetingDate(day: DaySpec, time: TimeOfDay | undefined, now: Date) {
  const d = new Date(now);
  const h = time?.h ?? 10;
  const m = time?.m ?? 0;
  let add = 0;
  if (day.kind === "tomorrow") add = 1;
  else if (day.kind === "weekday") {
    add = (day.dow - now.getDay() + 7) % 7;
    if (add === 0 && h * 60 + m <= now.getHours() * 60 + now.getMinutes()) add = 7;
  }
  d.setDate(d.getDate() + add);
  d.setHours(h, m, 0, 0);
  return d;
}

export function composeEnglish(
  parse: ParseResult,
  e: Entities,
  actions: Actions,
  confidence = 1,
): string {
  void confidence;
  if (parse.intent === "pipeline_audit") {
    const value = e.amount ? ` over ${formatINR(e.amount)}` : "";
    const stalled = parse.audit?.stalledOnly
      ? ` with no activity in the last ${parse.audit.stalledDays} days`
      : "";
    return `Show all deals${value}${stalled}.`;
  }
  if (parse.intent === "unknown") return "No CRM action detected — try naming a client, amount or meeting time.";
  const name = e.client ?? "the client";
  const parts: string[] = [];
  if (parse.meta.mentionsMet) parts.push(`Met ${name}${e.city ? ` in ${e.city}` : ""}.`);
  else parts.push(`Update for ${name}${e.city ? ` (${e.city})` : ""}.`);
  if (e.units !== undefined || e.tier) {
    parts.push(
      `They want ${e.units !== undefined ? `${e.units} units` : "units"}${e.tier ? ` on the ${e.tier} tier` : ""}${
        e.discount !== undefined ? ` at a ${e.discount}% discount` : ""
      }.`,
    );
  } else if (e.discount !== undefined) {
    parts.push(`Give ${name} a ${e.discount}% discount.`);
  }
  if (e.amount) parts.push(`Deal value: ${formatINR(e.amount)}.`);
  if (actions.explicitProposal) parts.push("Draft the SOW and proposal.");
  else if (actions.proposal) parts.push("Update the proposal.");
  if (actions.meeting) {
    parts.push(
      `Schedule the next meeting${e.day ? ` for ${dayName(e.day)}` : ""}${e.time ? ` at ${fmtTime(e.time)}` : ""}.`,
    );
  }
  if (/\b(log|note|notes)\b/.test(parse.text)) parts.push("Log these notes in the CRM.");
  return parts.join(" ");
}
