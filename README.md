# Vani Revenue Copilot

Build a responsive, voice-first web application called "VaniOps" (Voice-First RevOps Copilot) for Indian B2B field sales reps, regional distributors, and RevOps managers.

1. Users & Languages

• Target Users: Field sales executives visiting shops/factories (e.g., in Surat, Vadodara, Bengaluru), startup Account Executives, and RevOps managers auditing revenue.

• Languages & Accents: Must support Indian English accents, code-switched Hinglish, and regional Indian inputs (Hindi, Gujarati, Tamil) transcribed via Wispr Flow or browser Web Speech API into a live, auto-focused voice input bar, always normalizing final business records into clean English.

2. Step-by-Step Voice Flow

• Step 1 (Capture): The home screen opens directly to a large, thumb-friendly "Tap to Speak" microphone button and live transcript box (no cluttered menus).

• Step 2 (Field Deal, SOW & Scheduling Command): The user says: "Just met Mehta Traders in Surat, they want 50 units on the Pro tier at 10% discount—draft the SOW and proposal, log my notes, and schedule our next meeting for Friday at 4 PM."

	• System Response: Plays a subtle confirmation chime, displays a voice summary banner ("Updated Mehta Traders: ₹2,25,000, Proposal & SOW ready, Meeting booked for Friday 4:00 PM"), and simultaneously updates four panels:

a) CRM Pipeline Board: Moves Mehta Traders to "Proposal Sent" with deal value in ₹, discount %, and clean English notes.

b) Proposal & SOW Drawer: Generates a formatted PDF-ready Statement of Work and quote calculating unit price, 10% discount, and 18% GST.

c) Meeting Scheduler Card: Displays a confirmed calendar invite for Friday at 4:00 PM with agenda bullets.

• Step 3 (Manager Pipeline Audit): A manager speaks: "Show me all deals over 2 lakhs stuck this week."

• System Response: Filters the CRM table to highlight matching stalled deals, displays an executive summary card ("3 deals totaling ₹8,40,000 need follow-up"), and offers a one-tap "Send WhatsApp/Email Nudge" action.

3. Edge Cases & Error Handling (When Things Go Wrong)

• Background Traffic/Shop Noise: If audio confidence is low or background noise interrupts speech, display a yellow banner ("Noisy environment detected—caught partial update for Mehta Traders. Tap to add missing deal value or confirm?") instead of failing silently.

• Code-Switching & Accents: When users mix Hindi/Gujarati words with English (e.g., "Mehta Traders ko 10% discount dena hai, Friday ko meeting fix karo"), display the detected language tag ("Hinglish -> English") alongside both raw transcript and translated English fields so users can verify accuracy.

• Misheard Numbers, Names, or Dates: Highlight extracted entities (Client Name, ₹ Amount, Discount %, Date/Time) as editable inline pills. If a critical field like discount % or meeting time is ambiguous or missing, prompt with a quick voice/tap clarification chip (e.g., "Did you mean 15% or 50% discount?") before locking the SOW.

4. Buildable Prototype Specs

• Pre-populate the CRM with 4 realistic Indian B2B deals (Mehta Traders, Apex Textiles, Bharat Logistics, KiranaKart) and include 3 clickable "Test Voice Command" chips (English Deal+SOW, Hinglish Update, Manager Audit) so evaluators can test without a mic.

• Layout: Mobile-first single-column view on phones; 2-column split on desktop (left: Voice Command Center & Transcript; right: tabbed CRM Board, SOW/Proposal Preview, and Scheduled Meetings).

• Use React, Tailwind CSS, and local state with a deterministic rule-based/LLM parser so all voice commands work immediately with zero external API setup.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/040813bf-b78a-5a22-b7b8-36d46ec77097).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
