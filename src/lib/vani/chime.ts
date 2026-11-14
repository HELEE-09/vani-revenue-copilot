let ctx: AudioContext | null = null;

/** Subtle two-note confirmation chime (or a softer descending tone for warnings). */
export function playChime(kind: "success" | "warn" = "success") {
  if (typeof window === "undefined") return;
  try {
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx ??= new AC();
    const t = ctx.currentTime;
    const notes = kind === "warn" ? [523.25, 415.3] : [783.99, 1174.66];
    notes.forEach((freq, i) => {
      const o = ctx!.createOscillator();
      const g = ctx!.createGain();
      const start = t + i * 0.12;
      o.type = "sine";
      o.frequency.value = freq;
      g.gain.setValueAtTime(0, start);
      g.gain.linearRampToValueAtTime(kind === "warn" ? 0.05 : 0.07, start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.55);
      o.connect(g).connect(ctx!.destination);
      o.start(start);
      o.stop(start + 0.6);
    });
  } catch {
    /* audio is optional */
  }
}

export function speakSummary(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text.replace(/₹/g, "rupees "));
  u.lang = "en-IN";
  u.rate = 1.02;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}
