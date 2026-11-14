import { Download, FileText, Lock, PenLine } from "lucide-react";
import { format } from "date-fns";

import { Button } from "@/components/ui/button";
import { computeQuote, formatINR, formatINRPaise, toIndianWords } from "@/lib/vani/pricing";
import { useVani } from "@/lib/vani/store";
import type { Tier } from "@/lib/vani/types";
import { cn } from "@/lib/utils";

const SCOPE: Record<Tier, string[]> = {
  Starter: [
    "Starter licences for field sales reps with mobile CRM access",
    "Voice capture of visit notes in English and Indian languages",
    "Email support during business hours (10 AM – 7 PM IST)",
  ],
  Pro: [
    "Pro licences with voice-first CRM, proposal and SOW automation",
    "WhatsApp and email nudges with weekly pipeline audits",
    "Guided onboarding for up to 2 branches / showrooms",
    "Priority support (9 AM – 9 PM IST, Mon–Sat)",
  ],
  Enterprise: [
    "Enterprise licences with SSO, audit logs and approval workflows",
    "Custom integrations with existing ERP / Tally exports",
    "Dedicated customer success manager",
    "Regional-language training (Hindi, Gujarati, Tamil)",
  ],
};

export function ProposalPanel() {
  const { state, dispatch } = useVani();
  const proposal = state.proposals.find((p) => p.id === state.selectedProposalId) ?? state.proposals[0];

  if (!proposal) {
    return (
      <div className="flex flex-col items-center rounded-3xl border border-dashed bg-card/60 px-6 py-16 text-center">
        <span className="grid size-12 place-items-center rounded-2xl bg-primary-soft text-primary">
          <FileText />
        </span>
        <p className="mt-4 font-display text-lg font-semibold">No proposals yet</p>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Say “draft the SOW and proposal” after a field visit — I'll build a GST-ready quote here.
        </p>
      </div>
    );
  }

  const q = computeQuote(proposal.units, proposal.unitPrice, proposal.discount);
  const issued = new Date(proposal.issuedISO);
  const validTill = new Date(issued.getTime() + 15 * 864e5);
  const draft = proposal.status === "Draft";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {state.proposals.length > 1 && (
          <select
            aria-label="Choose proposal"
            value={proposal.id}
            onChange={(e) => dispatch({ type: "selectProposal", id: e.target.value })}
            className="rounded-full border bg-card px-3 py-1.5 text-xs font-semibold outline-none"
          >
            {state.proposals.map((p) => (
              <option key={p.id} value={p.id}>
                {p.number} · {p.client}
              </option>
            ))}
          </select>
        )}
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold",
            draft ? "bg-warning text-warning-foreground" : "bg-success-soft text-success",
          )}
        >
          {draft ? <PenLine className="size-3.5" /> : <Lock className="size-3.5" />}
          {draft ? "Draft — confirm discount to lock" : "Locked · ready to send"}
        </span>
        <Button size="sm" className="ml-auto rounded-full" onClick={() => window.print()} disabled={draft}>
          <Download /> Download PDF
        </Button>
      </div>

      <article id="sow-print" className="relative overflow-hidden rounded-3xl border bg-card p-6 text-[13px] leading-relaxed shadow-card sm:p-8">
        {draft && (
          <span className="pointer-events-none absolute right-6 top-24 rotate-[-18deg] rounded-lg border-4 border-warning-strong px-4 py-1 font-display text-3xl font-extrabold uppercase tracking-widest text-warning-strong opacity-60">
            Draft
          </span>
        )}
        <header className="flex flex-col gap-4 border-b-2 border-foreground pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="font-display text-xl font-extrabold">VaniOps Solutions Pvt. Ltd.</p>
            <p className="text-xs text-muted-foreground">Ring Road, Surat, Gujarat 395002 · GSTIN 24AAACV0000X1Z5 (sample)</p>
          </div>
          <div className="sm:text-right">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">Proposal &amp; Statement of Work</p>
            <p className="font-mono text-sm font-semibold">{proposal.number}</p>
            <p className="text-xs text-muted-foreground">
              Issued {format(issued, "d MMM yyyy")} · Valid till {format(validTill, "d MMM yyyy")}
            </p>
          </div>
        </header>

        <section className="grid gap-4 py-5 sm:grid-cols-2">
          <div>
            <p className="eyebrow">Prepared for</p>
            <p className="mt-1 text-base font-bold">{proposal.client}</p>
            <p className="text-muted-foreground">
              Attn: {proposal.contact} · {proposal.city}
            </p>
          </div>
          <div>
            <p className="eyebrow">Engagement</p>
            <p className="mt-1 font-semibold">
              {proposal.tier} tier · {proposal.units} units
            </p>
            <p className="text-muted-foreground">12-month subscription, billed upfront</p>
          </div>
        </section>

        <section>
          <h3 className="font-display text-sm font-bold uppercase tracking-wider">1. Scope of work</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {SCOPE[proposal.tier].map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </section>

        <section className="mt-6">
          <h3 className="font-display text-sm font-bold uppercase tracking-wider">2. Commercials</h3>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[420px]">
              <thead>
                <tr className="border-y bg-secondary/60 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-3 py-2 font-bold">Item</th>
                  <th className="px-3 py-2 text-right font-bold">Qty</th>
                  <th className="px-3 py-2 text-right font-bold">Unit price</th>
                  <th className="px-3 py-2 text-right font-bold">Amount</th>
                </tr>
              </thead>
              <tbody className="font-mono tabular">
                <tr className="border-b">
                  <td className="px-3 py-2.5 font-sans">VaniOps {proposal.tier} licence (annual)</td>
                  <td className="px-3 py-2.5 text-right">{proposal.units}</td>
                  <td className="px-3 py-2.5 text-right">{formatINR(proposal.unitPrice)}</td>
                  <td className="px-3 py-2.5 text-right">{formatINR(q.gross)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <dl className="ml-auto mt-3 w-full max-w-xs space-y-1.5 font-mono text-[13px] tabular">
            <Row label="Subtotal" value={formatINR(q.gross)} />
            <Row label={`Discount (${proposal.discount}%)`} value={`− ${formatINR(q.discountAmt)}`} tone={cn(draft && "rounded bg-warning px-1")} />
            <Row label="Taxable value" value={formatINR(q.taxable)} />
            <Row label="CGST @ 9%" value={formatINRPaise(q.cgst)} muted />
            <Row label="SGST @ 9%" value={formatINRPaise(q.sgst)} muted />
            <Row label="GST @ 18%" value={formatINR(q.gst)} />
            <div className="flex justify-between border-t-2 border-foreground pt-2 text-base font-bold">
              <dt className="font-sans">Grand total</dt>
              <dd>{formatINR(q.total)}</dd>
            </div>
          </dl>
          <p className="mt-2 text-right text-xs italic text-muted-foreground">Rupees {toIndianWords(q.total)} Only</p>
        </section>

        <section className="mt-6">
          <h3 className="font-display text-sm font-bold uppercase tracking-wider">3. Timeline</h3>
          <ol className="mt-2 grid gap-2 sm:grid-cols-3">
            {[
              ["Kick-off", "Within 3 working days of PO"],
              ["Rollout & training", "Week 1–2"],
              ["Go-live & review", "Week 3"],
            ].map(([t, d], i) => (
              <li key={t} className="rounded-xl bg-secondary/70 px-3 py-2">
                <p className="text-[11px] font-bold text-primary">Phase {i + 1}</p>
                <p className="font-semibold">{t}</p>
                <p className="text-xs text-muted-foreground">{d}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-6">
          <h3 className="font-display text-sm font-bold uppercase tracking-wider">4. Terms</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
            <li>50% advance with PO, balance on go-live. All prices in INR.</li>
            <li>GST @ 18% (CGST 9% + SGST 9%; IGST for inter-state supply).</li>
            <li>Proposal valid for 15 days from the issue date.</li>
          </ul>
        </section>

        <footer className="mt-8 grid grid-cols-2 gap-6 pt-2 text-xs text-muted-foreground">
          <div className="border-t border-foreground pt-1.5">For VaniOps Solutions Pvt. Ltd.</div>
          <div className="border-t border-foreground pt-1.5">For {proposal.client}</div>
        </footer>
      </article>
    </div>
  );
}

function Row({ label, value, muted, tone }: { label: string; value: string; muted?: boolean; tone?: string }) {
  return (
    <div className={cn("flex justify-between", muted && "text-xs text-muted-foreground")}>
      <dt className="font-sans">{label}</dt>
      <dd className={tone}>{value}</dd>
    </div>
  );
}
