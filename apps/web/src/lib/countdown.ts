// The countdown arithmetic, kept pure so it can be tested (PERF-014).
export interface Countdown { left: number; text: string; msToNextChange: number }

// left: milliseconds left (never negative). text: m:ss as shown on screen. msToNextChange: when the shown second next
// changes, so a screen can re-render once a second instead of twice a second.
export function countdown(endsAt: number, now: number): Countdown {
  const left = Math.max(0, endsAt - now);
  const msToNextChange = left === 0 ? 0 : (left % 1000) || 1000;
  return { left, text: mmss(left), msToNextChange };
}

// m:ss, Western digits. Callers localise the digits for display.
export function mmss(left: number): string {
  const m = Math.floor(left / 60000);
  const s = Math.floor((left % 60000) / 1000);
  return `${m}:${s.toString().padStart(2, "0")}`;
}
