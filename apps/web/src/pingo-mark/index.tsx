import { useEffect, useId, useMemo, useState } from "react";
import "../pingo-host/pingo-mark.css";
import { prefixDefs } from "../pingo-host";
import turnLight from "../pingo-host/marks/pingo-mark-turn-light.svg?raw";
import turnDark from "../pingo-host/marks/pingo-mark-turn-dark.svg?raw";
import receivedLight from "../pingo-host/marks/pingo-mark-received-light.svg?raw";
import receivedDark from "../pingo-host/marks/pingo-mark-received-dark.svg?raw";
import outLight from "../pingo-host/marks/pingo-mark-out-light.svg?raw";
import outDark from "../pingo-host/marks/pingo-mark-out-dark.svg?raw";

// Pingo's mark on the phone controller: this player's own turn, an answer or vote received, or out of the game.
// Shown only on this player's phone. Decorative (aria-hidden): the text on screen says the same thing.
export type MarkKind = "turn" | "received" | "out";
const SVG: Record<MarkKind, { light: string; dark: string }> = {
  turn: { light: turnLight, dark: turnDark },
  received: { light: receivedLight, dark: receivedDark },
  out: { light: outLight, dark: outDark },
};

// The theme in use: the app's own choice (data-theme) when there is one, otherwise the device setting.
function useTheme(): "light" | "dark" {
  const read = () => {
    const set = document.documentElement.dataset.theme;
    if (set === "light" || set === "dark") return set;
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  };
  const [theme, setTheme] = useState<"light" | "dark">(read);
  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(read()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);
  return theme;
}

export function PingoMark({ kind, size = 88 }: { kind: MarkKind; size?: number }) {
  const theme = useTheme();
  const instance = useId().replace(/[^a-zA-Z0-9]/g, "");
  const markup = useMemo(() => prefixDefs(SVG[kind][theme], instance), [kind, theme, instance]);
  return (
    <div
      className={`pingo-mark pingo-mark--${kind}`}
      aria-hidden="true"
      style={{ width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}
