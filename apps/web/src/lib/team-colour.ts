// Team colours are CSS variables like var(--color-team-3). The fill is for borders, dots and backgrounds (3:1);
// text uses the matching --color-team-N-text, which reaches 4.5:1 on the page in light and dark mode.
export function teamText(colour: string): string {
  const n = /--color-team-(\d+)\)/.exec(colour)?.[1];
  return n ? `var(--color-team-${n}-text)` : "var(--color-text)";
}
