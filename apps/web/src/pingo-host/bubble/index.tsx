import lines from "./lines.json";
import "./bubble.css";

// Pingo's speech bubble (batch 4). The lines are data (lines.json): they are not written here. A line is picked at random
// for the event, never the same as the last line used for that event. {name} is the player's name as plain text (React
// escapes it), cut to 14 characters with an ellipsis. Lines that need a name are skipped when no name is given.

export type BubbleKey = Exclude<keyof typeof lines, "_note">;
type Lang = "ar" | "en";
const last: Partial<Record<BubbleKey, string>> = {};

export function pickLine(key: BubbleKey, lang: Lang, name?: string): string | null {
  const list = (lines[key] as Record<Lang, string[]>)[lang];
  const usable = list.filter((l) => !l.includes("{name}") || Boolean(name));
  if (usable.length === 0) return null;
  let choice = usable[Math.floor(Math.random() * usable.length)];
  if (usable.length > 1 && choice === last[key]) choice = usable[(usable.indexOf(choice) + 1) % usable.length];
  last[key] = choice;
  const shown = name ? ([...name].length > 14 ? [...name].slice(0, 13).join("") + "…" : name) : "";
  return choice.replace("{name}", shown);
}

// The bubble itself. Decorative (aria-hidden): the game screen already shows what happened, as text.
export function PingoBubble({ text, leaving }: { text: string; leaving: boolean }) {
  return <div className={`pingo-bubble${leaving ? " leaving" : ""}`} aria-hidden="true">{text}</div>;
}
