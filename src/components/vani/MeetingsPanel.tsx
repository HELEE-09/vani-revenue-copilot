import { format } from "date-fns";
import { CalendarCheck2, CalendarClock, CalendarPlus, Download, MapPin, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useVani } from "@/lib/vani/store";
import type { Meeting } from "@/lib/vani/types";
import { cn } from "@/lib/utils";

const DURATION_MIN = 45;

function gcalStamp(d: Date) {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function googleLink(m: Meeting) {
  const start = new Date(m.startISO);
  const end = new Date(start.getTime() + DURATION_MIN * 60000);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `Follow-up: ${m.client} × VaniOps`,
    dates: `${gcalStamp(start)}/${gcalStamp(end)}`,
    details: `Agenda:\n- ${m.agenda.join("\n- ")}`,
    location: m.location,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function downloadIcs(m: Meeting) {
  const start = new Date(m.startISO);
  const end = new Date(start.getTime() + DURATION_MIN * 60000);
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//VaniOps//EN",
    "BEGIN:VEVENT",
    `UID:${m.id}@vaniops`,
    `DTSTAMP:${gcalStamp(new Date())}`,
    `DTSTART:${gcalStamp(start)}`,
    `DTEND:${gcalStamp(end)}`,
    `SUMMARY:Follow-up: ${m.client} × VaniOps`,
    `LOCATION:${m.location}`,
    `DESCRIPTION:${m.agenda.join("\\n")}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${m.client.replace(/\s+/g, "-")}-meeting.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

export function MeetingsPanel() {
  const { state } = useVani();
  if (state.meetings.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-3xl border border-dashed bg-card/60 px-6 py-16 text-center">
        <span className="grid size-12 place-items-center rounded-2xl bg-primary-soft text-primary">
          <CalendarClock />
        </span>
        <p className="mt-4 font-display text-lg font-semibold">No meetings booked</p>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">Say “schedule our next meeting for Friday at 4 PM”.</p>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {state.meetings.map((m) => (
        <MeetingCard key={m.id} m={m} />
      ))}
    </div>
  );
}

function MeetingCard({ m }: { m: Meeting }) {
  const { state, edit } = useVani();
  const start = new Date(m.startISO);
  const end = new Date(start.getTime() + DURATION_MIN * 60000);
  const confirmed = m.status === "Confirmed";
  const canFix = state.command?.id === m.commandId;
  return (
    <article className="rise-in overflow-hidden rounded-3xl border bg-card shadow-card">
      <div
        className={cn(
          "flex items-center gap-2 px-5 py-2 text-xs font-bold",
          confirmed ? "bg-success-soft text-success" : "bg-warning text-warning-foreground",
        )}
      >
        {confirmed ? <CalendarCheck2 className="size-4" /> : <CalendarClock className="size-4" />}
        {confirmed ? "Calendar invite confirmed" : "Tentative — pick a time to send the invite"}
      </div>
      <div className="flex gap-4 p-5">
        <div className="ink-panel flex w-20 shrink-0 flex-col items-center justify-center rounded-2xl py-3 text-center">
          <span className="text-[11px] font-bold uppercase tracking-widest opacity-80">{format(start, "EEE")}</span>
          <span className="font-display text-3xl font-extrabold leading-none">{format(start, "d")}</span>
          <span className="text-xs font-semibold uppercase opacity-80">{format(start, "MMM")}</span>
        </div>
        <div className="min-w-0 flex-1">
          <h4 className="font-display text-lg font-bold leading-tight">Follow-up: {m.client} × VaniOps</h4>
          <p className="mt-1 font-mono text-sm font-semibold tabular">
            {m.hasTime ? `${format(start, "h:mm a")} – ${format(end, "h:mm a")} IST` : "Time TBD"}
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
            <MapPin className="size-3.5" /> {m.location}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Users className="size-3.5" /> {m.attendees.join(", ")}
          </p>
        </div>
      </div>
      <div className="border-t px-5 py-4">
        <p className="eyebrow">Agenda</p>
        <ul className="mt-2 space-y-1.5 text-sm">
          {m.agenda.map((a) => (
            <li key={a} className="flex gap-2">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
              {a}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-wrap gap-2 border-t bg-secondary/50 px-5 py-3">
        {!confirmed && canFix ? (
          ["11 am", "4 pm", "6 pm"].map((t) => (
            <Button key={t} variant="accent" size="pill" onClick={() => edit("time", t)}>
              {t.toUpperCase()}
            </Button>
          ))
        ) : (
          <>
            <Button asChild size="sm" className="rounded-full">
              <a href={googleLink(m)} target="_blank" rel="noreferrer">
                <CalendarPlus /> Add to Google Calendar
              </a>
            </Button>
            <Button variant="outline" size="sm" className="rounded-full" onClick={() => downloadIcs(m)}>
              <Download /> .ics
            </Button>
          </>
        )}
      </div>
    </article>
  );
}
