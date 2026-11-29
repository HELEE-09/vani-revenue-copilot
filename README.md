# VaniOps — Voice-First RevOps Copilot for Bharat

VaniOps is a responsive, voice-first Revenue Operations (RevOps) copilot built for Indian B2B field sales executives, regional distributors, and RevOps managers. It turns messy spoken updates (in English, Hinglish, and regional Indian languages) into structured CRM deal updates, GST-compliant quotes, Statements of Work (SOWs), scheduled follow-up meetings, and conversational pipeline audits.

- **Live Deployed App:** [https://vani-revenue-copilot.lovable.app/](https://vani-revenue-copilot.lovable.app/)
- **GitHub Repository:** [https://github.com](https://github.com/HELEE-09/vani-revenue-copilot)

## Key Capabilities
- **Voice-First Capture (Wispr Flow + Web Speech API):** Dictate updates directly via Wispr Flow or the browser microphone into a live transcript bar.
- **Instant Multi-Action Execution:** One spoken command simultaneously updates the CRM Pipeline Board, generates a GST-calculated Proposal & SOW, and creates a scheduled meeting card.
- **Human-in-the-Loop Error Recovery:** Highlights extracted entities (Client, ₹ Amount, Discount %, Date/Time) as editable inline pills and flags noisy or ambiguous inputs before locking quotes.
- **Manager Pipeline Audit:** Run spoken revenue queries (e.g., *"Show me all deals over 2 lakhs stuck this week"*) to filter stalled deals and trigger instant follow-up nudges.

## How to Run with Docker Compose

1. Clone the repository:
   ```bash
   git clone https://github.com.git
   cd vani-revenue-copilot
   ```

2. Build and start the container:
   ```bash
   docker compose up --build
   ```

3. Open your browser at [http://localhost:3000](http://localhost:3000).

## Environment Variables
No external API keys are required to run this prototype—VaniOps works out of the box with deterministic local parsing and Wispr Flow / browser speech input:
- `NODE_ENV=production` (configured automatically in `docker-compose.yml`)

## How to Test with Wispr Flow
1. Open [http://localhost:3000](http://localhost:3000) or visit the live deployed app at [https://vani-revenue-copilot.lovable.app/](https://vani-revenue-copilot.lovable.app/).
2. Click inside the **"Speak, type, or dictate with Wispr Flow..."** input box.
3. Hold your Wispr Flow hotkey, speak a deal update or manager audit in English or Hinglish, release, and press **Enter**.

---

## Product Specification & Voice Architecture

### 1. Users & Languages
- **Target Users:** Field sales executives visiting shops/factories (e.g., in Surat, Vadodara, Bengaluru), startup Account Executives, and RevOps managers auditing revenue.
- **Languages & Accents:** Supports Indian English accents, code-switched Hinglish, and regional Indian inputs (Hindi, Gujarati, Tamil) transcribed via Wispr Flow or browser Web Speech API into a live voice input bar, normalizing final business records into clean English.

### 2. Step-by-Step Voice Flow
- **Step 1 (Capture):** Opens directly to a large, thumb-friendly "Tap to Speak" microphone button and live transcript box.
- **Step 2 (Field Deal, SOW & Scheduling Command):** Example spoken input: *"Just met Mehta Traders in Surat, they want 50 units on the Pro tier at 10% discount—draft the SOW and proposal, log my notes, and schedule our next meeting for Friday at 4 PM."*
  - **System Response:** Plays a subtle confirmation chime, displays a voice summary banner (*"Updated Mehta Traders: ₹2,25,000, Proposal & SOW ready, Meeting booked for Friday 4:00 PM"*), and simultaneously updates:
    - **CRM Pipeline Board:** Moves Mehta Traders to "Proposal Sent" with deal value in ₹, discount %, and clean English notes.
    - **Proposal & SOW Drawer:** Generates a formatted Statement of Work and quote calculating unit price, 10% discount, and 18% GST.
    - **Meeting Scheduler Card:** Displays a confirmed calendar invite for Friday at 4:00 PM with agenda bullets.
- **Step 3 (Manager Pipeline Audit):** Example spoken input: *"Show me all deals over 2 lakhs stuck this week."*
  - **System Response:** Filters the CRM table to highlight matching stalled deals, displays an executive summary card (*"3 deals totaling ₹8,40,000 need follow-up"*), and offers a one-tap "Send WhatsApp/Email Nudge" action.

### 3. Edge Cases & Error Handling
- **Background Traffic/Shop Noise:** Flags low-confidence/noisy speech with a yellow warning banner instead of failing silently.
- **Code-Switching & Accents:** Displays a detected language badge (`Hinglish -> English`) alongside raw and translated English fields.
- **Misheard Numbers, Names, or Dates:** Highlights extracted entities (Client Name, ₹ Amount, Discount %, Date/Time) as editable inline pills or quick clarification chips before locking the SOW.
