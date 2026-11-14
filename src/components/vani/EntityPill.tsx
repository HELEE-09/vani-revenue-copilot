import { useState, type ReactNode } from "react";
import { Pencil } from "lucide-react";

import { cn } from "@/lib/utils";

export type PillTone = "ok" | "inferred" | "missing" | "ambiguous";

interface EntityPillProps {
  label: string;
  value?: string;
  tone: PillTone;
  icon: ReactNode;
  hint?: string;
  editValue: string;
  placeholder?: string;
  options?: string[];
  onCommit: (raw: string) => boolean;
}

const TONES: Record<PillTone, string> = {
  ok: "border-primary/30 bg-primary-soft text-foreground",
  inferred: "border-border bg-secondary text-secondary-foreground",
  missing: "border-dashed border-input bg-transparent text-muted-foreground",
  ambiguous: "border-warning-strong bg-warning text-warning-foreground",
};

export function EntityPill({ label, value, tone, icon, hint, editValue, placeholder, options, onCommit }: EntityPillProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(editValue);

  const commit = (raw: string) => {
    if (raw.trim() === editValue.trim()) return setEditing(false);
    if (onCommit(raw)) setEditing(false);
  };

  if (editing) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-primary bg-card py-1 pl-3 pr-1 text-sm">
        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</span>
        {options ? (
          <select
            autoFocus
            defaultValue={editValue}
            onChange={(e) => commit(e.target.value)}
            onBlur={() => setEditing(false)}
            className="rounded-full bg-background px-2 py-0.5 text-sm font-semibold outline-none"
          >
            {!editValue && <option value="">Choose…</option>}
            {options.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        ) : (
          <input
            autoFocus
            value={draft}
            placeholder={placeholder}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => commit(draft)}
            onKeyDown={(e) => {
              if (e.key === "Enter") commit(draft);
              if (e.key === "Escape") setEditing(false);
            }}
            className="w-32 rounded-full bg-background px-2 py-0.5 text-sm font-semibold outline-none"
          />
        )}
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        setDraft(editValue);
        setEditing(true);
      }}
      title={hint}
      className={cn(
        "group inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition hover:border-primary",
        TONES[tone],
      )}
    >
      <span className="opacity-70 [&_svg]:size-3.5">{icon}</span>
      <span className="text-[10px] font-bold uppercase tracking-wider opacity-70">{label}</span>
      <span className="font-semibold tabular">{value ?? "Add"}</span>
      {hint && <span className="text-[11px] italic opacity-70">· {hint}</span>}
      <Pencil className="size-3 opacity-40 group-hover:opacity-100" />
    </button>
  );
}
