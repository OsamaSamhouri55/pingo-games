import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import "./pingo-host.css";
import idleSvg from "./states/idle.svg?raw";
import waveSvg from "./states/wave.svg?raw";
import happySvg from "./states/happy.svg?raw";
import oopsSvg from "./states/oops.svg?raw";
import cheerSvg from "./states/cheer.svg?raw";

// Pingo, the host mascot on the TV. The drawings come from the states reference (pingo-states-batch1), inline so the
// CSS can animate their groups by id. The animation lives in pingo-host.css, scoped to .pingo-host.

export type PingoState = "idle" | "wave" | "happy" | "oops" | "cheer";
const SVG: Record<PingoState, string> = { idle: idleSvg, wave: waveSvg, happy: happySvg, oops: oopsSvg, cheer: cheerSvg };
// How long a reaction plays before Pingo returns to idle. Cheer has no timer: it stays until the results screen closes.
export const REACTION_MS = 1800;

// The game events Pingo reacts to. Game code sends events only; it never handles animation.
export type PingoEvent = "playerJoined" | "gameStart" | "answerCorrect" | "teamScored" | "answerWrong" | "timeUp" | "roundWinner" | "gameWinner";
const STATE_FOR: Record<PingoEvent, PingoState> = {
  playerJoined: "wave", gameStart: "wave",
  answerCorrect: "happy", teamScored: "happy",
  answerWrong: "oops", timeUp: "oops",
  roundWinner: "cheer", gameWinner: "cheer",
};
// Several events in the same moment play one reaction, not one each.
const DEBOUNCE_MS = 400;

// The defs ids used by url(#id) references are prefixed per instance, so two Pingos on one page never clash.
// Element ids (#head, #arm-right, ...) are kept as delivered: the CSS animates them.
function prefixDefs(svg: string, prefix: string): string {
  const refs = new Set([...svg.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1]));
  let out = svg;
  for (const id of refs) {
    out = out.split(`id="${id}"`).join(`id="${prefix}-${id}"`);
    out = out.split(`url(#${id})`).join(`url(#${prefix}-${id})`);
  }
  return out;
}

// The figure. Decorative: the words on screen say what happened. Remounted (via key) on each reaction, so the pose restarts.
export function PingoHost({ state, height = 220, onDone }: { state: PingoState; height?: number; onDone?: () => void }) {
  const instance = useId().replace(/[^a-zA-Z0-9]/g, "");
  const markup = useMemo(() => prefixDefs(SVG[state], instance), [state, instance]);
  useEffect(() => {
    if (state === "cheer" || !onDone) return;
    const t = window.setTimeout(onDone, REACTION_MS);
    return () => window.clearTimeout(t);
  }, [state, onDone]);
  return (
    <div
      className={`pingo-host pingo-host--${state}`}
      aria-hidden="true"
      style={{ height, width: Math.round(height * 0.8) }}
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}

// The controller: one reaction at a time, the newest event wins, a burst plays once, and Pingo returns to idle.
export function usePingoHost() {
  const [state, setState] = useState<PingoState>("idle");
  const [nonce, setNonce] = useState(0);
  const pending = useRef<PingoEvent | null>(null);
  const debounce = useRef<number | undefined>(undefined);

  const play = useCallback((next: PingoState) => {
    setState(next);
    setNonce((n) => n + 1);
  }, []);

  const react = useCallback((event: PingoEvent) => {
    pending.current = event;
    if (debounce.current !== undefined) return;
    debounce.current = window.setTimeout(() => {
      debounce.current = undefined;
      const e = pending.current;
      pending.current = null;
      if (e) play(STATE_FOR[e]);
    }, DEBOUNCE_MS);
  }, [play]);

  // Pingo goes back to idle when a reaction ends (called by PingoHost after REACTION_MS).
  const back = useCallback(() => setState("idle"), []);
  // Cheer holds until the results screen is left.
  const hold = useCallback((next: PingoState) => play(next), [play]);

  useEffect(() => () => { if (debounce.current !== undefined) window.clearTimeout(debounce.current); }, []);

  return { state, nonce, react, back, hold };
}
