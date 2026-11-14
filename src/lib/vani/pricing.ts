import type { Tier } from "./types";

/** Per-unit list price in ₹ for each plan tier. */
export const TIER_PRICE: Record<Tier, number> = { Starter: 2000, Pro: 5000, Enterprise: 12000 };
export const GST_RATE = 0.18;

export function dealValue(units: number, tier: Tier, discount: number) {
  return Math.round(units * TIER_PRICE[tier] * (1 - discount / 100));
}

export function computeQuote(units: number, unitPrice: number, discount: number) {
  const gross = units * unitPrice;
  const discountAmt = Math.round((gross * discount) / 100);
  const taxable = gross - discountAmt;
  const gst = Math.round(taxable * GST_RATE);
  return { gross, discountAmt, taxable, cgst: gst / 2, sgst: gst / 2, gst, total: taxable + gst };
}

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});
const inrPaise = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const formatINR = (n: number) => inr.format(Math.round(n));
export const formatINRPaise = (n: number) => inrPaise.format(n);

export function formatLakh(n: number) {
  if (n >= 1e7) return `₹${(n / 1e7).toFixed(2).replace(/\.?0+$/, "")} Cr`;
  if (n >= 1e5) return `₹${(n / 1e5).toFixed(2).replace(/\.?0+$/, "")} L`;
  return formatINR(n);
}

const ONES = [
  "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
  "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen",
];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function two(n: number): string {
  if (n < 20) return ONES[n];
  return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : "");
}
function three(n: number): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  return [h ? `${ONES[h]} Hundred` : "", r ? two(r) : ""].filter(Boolean).join(" ");
}

/** Indian-system amount in words, e.g. 265500 → "Two Lakh Sixty-Five Thousand Five Hundred". */
export function toIndianWords(amount: number): string {
  let n = Math.round(amount);
  if (n === 0) return "Zero";
  const crore = Math.floor(n / 1e7);
  n %= 1e7;
  const lakh = Math.floor(n / 1e5);
  n %= 1e5;
  const thousand = Math.floor(n / 1000);
  n %= 1000;
  const parts: string[] = [];
  if (crore) parts.push(`${three(crore)} Crore`);
  if (lakh) parts.push(`${two(lakh)} Lakh`);
  if (thousand) parts.push(`${two(thousand)} Thousand`);
  if (n) parts.push(three(n));
  return parts.join(" ");
}
