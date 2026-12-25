import type { CSSProperties } from "react";

// The ink for initials on a team colour. The colour is a CSS variable like var(--color-team-3); its ink is
// var(--color-on-team-3), which is chosen in the token file to pass 4.5:1 on that fill.
export function teamInk(colour: string): string {
  const n = /--color-team-(\d+)/.exec(colour)?.[1];
  return n ? `var(--color-on-team-${n})` : "var(--color-on-accent)";
}

// Background and initials ink for an avatar.
export function avatarStyle(colour: string): CSSProperties {
  return { background: colour, ["--ink" as string]: teamInk(colour) } as CSSProperties;
}
