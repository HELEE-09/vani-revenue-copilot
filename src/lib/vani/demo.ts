export interface DemoCommand {
  id: string;
  label: string;
  text: string;
  confidence: number;
}

export const DEMO_COMMANDS: DemoCommand[] = [
  {
    id: "english",
    label: "English Deal + SOW",
    text: "Just met Mehta Traders in Surat, they want 50 units on the Pro tier at 10% discount—draft the SOW and proposal, log my notes, and schedule our next meeting for Friday at 4 PM.",
    confidence: 0.94,
  },
  {
    id: "hinglish",
    label: "Hinglish Update",
    text: "Mehta Traders ko 10% discount dena hai, Friday ko meeting fix karo",
    confidence: 0.88,
  },
  {
    id: "audit",
    label: "Manager Audit",
    text: "Show me all deals over 2 lakhs stuck this week.",
    confidence: 0.95,
  },
];

export const EDGE_COMMANDS: DemoCommand[] = [
  {
    id: "noisy",
    label: "Noisy shop floor",
    text: "Just met Mehta Traders in Surat [traffic noise] … units on the Pro tier … [horn] schedule meeting Friday 4 PM",
    confidence: 0.46,
  },
  {
    id: "misheard",
    label: "Misheard discount",
    text: "Apex Textiles wants fifty percent discount on 25 Enterprise units, send the proposal",
    confidence: 0.81,
  },
  {
    id: "gujarati",
    label: "Gujarati mix",
    text: "Bharat Logistics ne 60 unit Pro plan joie che, shukravare 11 vaage meeting rakho",
    confidence: 0.83,
  },
  {
    id: "tamil",
    label: "Tamil mix",
    text: "KiranaKart ku 150 units Starter venum, naalai 4 mani meeting fix pannunga",
    confidence: 0.8,
  },
  {
    id: "hindi",
    label: "हिन्दी script",
    text: "मेहता ट्रेडर्स के साथ शुक्रवार शाम 4 बजे मीटिंग फिक्स करो",
    confidence: 0.86,
  },
];
