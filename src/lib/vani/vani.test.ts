import { describe, expect, it } from "vitest";

import { DEMO_COMMANDS, EDGE_COMMANDS } from "./demo";
import { parseCommand } from "./parser";
import { computeQuote, formatINR } from "./pricing";
import { clarificationsFor, initialState, vaniReducer } from "./store";

const NOW = new Date("2026-11-16T10:00:00+05:30").getTime(); // a Monday
const run = (state = initialState(), text: string, confidence = 0.95) =>
  vaniReducer(state, { type: "submit", raw: text, confidence, source: "demo", now: NOW });

describe("VaniOps commands", () => {
  it("English deal command moves Mehta Traders to Proposal Sent at ₹2,25,000", () => {
    const s = run(undefined, DEMO_COMMANDS[0].text);
    const mehta = s.deals.find((d) => d.client === "Mehta Traders")!;
    expect(mehta.stage).toBe("Proposal Sent");
    expect(mehta.value).toBe(225000);
    expect(mehta.discount).toBe(10);
    expect(s.summary?.text).toBe(
      "Updated Mehta Traders: ₹2,25,000, Proposal & SOW ready, Meeting booked for Friday 4:00 PM",
    );
    expect(s.meetings[0].status).toBe("Confirmed");
    expect(new Date(s.meetings[0].startISO).getDay()).toBe(5);
  });

  it("quote applies the 10% discount then 18% GST", () => {
    const q = computeQuote(50, 5000, 10);
    expect(q.taxable).toBe(225000);
    expect(q.gst).toBe(40500);
    expect(q.total).toBe(265500);
  });

  it("manager audit finds 3 stalled deals over 2 lakhs totaling ₹8,40,000", () => {
    const s = run(undefined, DEMO_COMMANDS[2].text);
    expect(s.audit?.ids.length).toBe(3);
    expect(s.audit?.total).toBe(840000);
    expect(s.summary?.text).toBe(`3 deals totaling ${formatINR(840000)} need follow-up`);
  });

  it("Hinglish is tagged and asks for the missing meeting time", () => {
    const s = run(undefined, DEMO_COMMANDS[1].text);
    expect(s.command?.parse.language.label).toBe("Hinglish → English");
    expect(clarificationsFor(s.command!).map((c) => c.field)).toEqual(["time"]);
    const fixed = vaniReducer(s, { type: "edit", field: "time", raw: "4 pm", now: NOW });
    expect(fixed.meetings[0].status).toBe("Confirmed");
  });

  it("asks 15% or 50% before locking a misheard discount", () => {
    const s = run(undefined, EDGE_COMMANDS[1].text, 0.81);
    const c = clarificationsFor(s.command!).find((x) => x.field === "discount");
    expect(c?.question).toBe("Did you mean 15% or 50% discount?");
    expect(s.proposals[0].status).toBe("Draft");
    const fixed = vaniReducer(s, { type: "edit", field: "discount", raw: "15", now: NOW });
    expect(fixed.proposals[0].status).toBe("Ready");
    expect(fixed.proposals.length).toBe(1);
  });

  it("holds a noisy partial update until the rep confirms", () => {
    const s = run(undefined, EDGE_COMMANDS[0].text, 0.46);
    expect(s.command?.status).toBe("held");
    expect(s.deals.find((d) => d.client === "Mehta Traders")!.stage).toBe("Qualified");
    const withUnits = vaniReducer(s, { type: "edit", field: "units", raw: "50", now: NOW });
    const done = vaniReducer(withUnits, { type: "confirm", now: NOW });
    // 50 Pro units at Mehta's existing 0% discount (no discount was heard).
    expect(done.deals.find((d) => d.client === "Mehta Traders")!.value).toBe(250000);
  });

  it("reads Gujarati, Tamil and Devanagari mixes", () => {
    const g = parseCommand(EDGE_COMMANDS[2].text, initialState().deals);
    expect(g.language.code).toBe("gujlish");
    expect(g.entities).toMatchObject({ client: "Bharat Logistics", units: 60, tier: "Pro", time: { h: 11, m: 0 } });
    const t = parseCommand(EDGE_COMMANDS[3].text, initialState().deals);
    expect(t.language.code).toBe("tanglish");
    expect(t.entities).toMatchObject({ client: "KiranaKart", units: 150, day: { kind: "tomorrow" }, time: { h: 16, m: 0 } });
    const h = parseCommand(EDGE_COMMANDS[4].text, initialState().deals);
    expect(h.language.code).toBe("hi");
    expect(h.entities).toMatchObject({ client: "Mehta Traders", time: { h: 16, m: 0 } });
  });
});
