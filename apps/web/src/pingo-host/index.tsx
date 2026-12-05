import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import "./pingo-host.css";
import "./pingo-host-batch2.css";
import "./pingo-host-costumes.css";
import "./pingo-host-batch4.css";
import { applyCostume, type CostumeId } from "./costumes";
import { playSound, startTicks, stopTicks, type SoundName } from "./sound";
import { pickLine, PingoBubble, type BubbleKey } from "./bubble";
import idleSvg from "./states/idle.svg?raw";
import waveSvg from "./states/wave.svg?raw";
import happySvg from "./states/happy.svg?raw";
import oopsSvg from "./states/oops.svg?raw";
import cheerSvg from "./states/cheer.svg?raw";
import happyBSvg from "./states/happyB.svg?raw";
import oopsBSvg from "./states/oopsB.svg?raw";
import cheerBSvg from "./states/cheerB.svg?raw";
import waitingSvg from "./states/waiting.svg?raw";
import tenseSvg from "./states/tense.svg?raw";
import thinkSvg from "./states/think.svg?raw";
import boredSvg from "./states/bored.svg?raw";
import sleepSvg from "./states/sleep.svg?raw";

// Pingo, the host mascot on the TV. The drawings come from the states references (batch 1 and batch 2), inline so the
// CSS can animate their groups by id. The animation lives in the .css files next to this one, scoped to .pingo-host.

// Continuous states loop while their condition holds. Reactions play on top for about REACTION_MS, then the continuous
// state that is still active comes back.
export type ContinuousState = "idle" | "waiting" | "tense" | "think" | "bored" | "sleep";
export type ReactionState = "wave" | "happy" | "oops" | "cheer" | "happyB" | "oopsB" | "cheerB";
export type PingoState = ContinuousState | ReactionState;

const SVG: Record<PingoState, string> = {
  idle: idleSvg, waiting: waitingSvg, tense: tenseSvg, think: thinkSvg, bored: boredSvg, sleep: sleepSvg,
  wave: waveSvg, happy: happySvg, oops: oopsSvg, cheer: cheerSvg, happyB: happyBSvg, oopsB: oopsBSvg, cheerB: cheerBSvg,
};
const REACTION_STATES: ReadonlySet<PingoState> = new Set<PingoState>(["wave", "happy", "oops", "cheer", "happyB", "oopsB", "cheerB"]);
// Each reaction has a second pose (batch 4). It alternates with the first, so the same pose never comes twice in a row.
const VARIANT_OF: Partial<Record<ReactionState, ReactionState>> = { happy: "happyB", oops: "oopsB", cheer: "cheerB" };
const lastPose: Partial<Record<ReactionState, ReactionState>> = {};
export const REACTION_MS = 1800;

// The game events Pingo reacts to. Game code sends events only; it never handles animation.
export type PingoEvent =
  | "playerJoined" | "gameStart" | "answerCorrect" | "teamScored" | "answerWrong" | "timeUp" | "roundWinner" | "gameWinner"
  | "timerStart" | "timerLow" | "timerEnd" | "votingStart" | "votingEnd" | "idleTooLong" | "playerActed" | "nightStart" | "nightEnd";
const REACTION_FOR: Partial<Record<PingoEvent, ReactionState>> = {
  playerJoined: "wave", gameStart: "wave",
  answerCorrect: "happy", teamScored: "happy",
  answerWrong: "oops", timeUp: "oops",
  roundWinner: "cheer", gameWinner: "cheer",
};
// The sound for each event (the TV only). Ticks and the night sound are handled where their state changes.
const SOUND_FOR: Partial<Record<PingoEvent, SoundName>> = {
  playerJoined: "join", gameStart: "join", answerCorrect: "correct", answerWrong: "wrong", timeUp: "timeup",
  roundWinner: "winner", gameWinner: "winner",
};
// The speech line for each event (lines.json). Events not listed here say nothing.
const BUBBLE_FOR: Partial<Record<PingoEvent, BubbleKey>> = {
  playerJoined: "playerJoined", gameStart: "gameStart", answerCorrect: "answerCorrect", answerWrong: "answerWrong",
  timeUp: "timeUp", timerLow: "timerLow", votingStart: "votingStart", idleTooLong: "idleTooLong", nightStart: "nightStart",
  roundWinner: "winner", gameWinner: "winner",
};
const BUBBLE_GAP_MS = 3000;   // at most one bubble every 3 s; events in between still animate Pingo
const BUBBLE_MS = 2200;       // shown for about 2.2 s, then it fades out
// Several reactions in the same moment play one, not one each.
const DEBOUNCE_MS = 400;

// The defs ids used by url(#id) references are prefixed per instance, so two Pingos on one page never clash.
// Element ids (#head, #arm-right, ...) are kept as delivered: the CSS animates them.
export function prefixDefs(svg: string, prefix: string): string {
  const refs = new Set([...svg.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1]));
  let out = svg;
  for (const id of refs) {
    out = out.split(`id="${id}"`).join(`id="${prefix}-${id}"`);
    out = out.split(`url(#${id})`).join(`url(#${prefix}-${id})`);
  }
  return out;
}

// The figure. Decorative: the words on screen say what happened. Remounted (via key) on each change, so the pose restarts.
export function PingoHost({ state, height = 220, onDone, costume = "none" }: { state: PingoState; height?: number; onDone?: () => void; costume?: CostumeId }) {
  const instance = useId().replace(/[^a-zA-Z0-9]/g, "");
  const markup = useMemo(() => prefixDefs(SVG[state], instance), [state, instance]);
  const ref = useRef<HTMLDivElement>(null);
  // The costume is a layer on the state's drawing; it is applied after each render, so it follows every state.
  useLayoutEffect(() => {
    const svg = ref.current?.querySelector("svg");
    if (svg) applyCostume(svg, costume, state);
  }, [markup, costume, state]);
  useEffect(() => {
    if (!REACTION_STATES.has(state) || state === "cheer" || state === "cheerB" || !onDone) return;
    const t = window.setTimeout(onDone, REACTION_MS);
    return () => window.clearTimeout(t);
  }, [state, onDone]);
  return (
    <div
      ref={ref}
      className={`pingo-host pingo-host--${state} pingo-host--costume-${costume}`}
      aria-hidden="true"
      style={{ height, width: Math.round(height * 0.8) }}
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}

// The controller. Two layers: a continuous base state (waiting, tense, think, bored, sleep, or idle) and a reaction
// that plays on top of it. When a reaction ends, the base state that is still active comes back.
export function usePingoHost(lang: "ar" | "en" = "ar") {
  const [base, setBase] = useState<ContinuousState>("idle");
  const [overlay, setOverlay] = useState<ReactionState | null>(null);
  const [nonce, setNonce] = useState(0);
  const cur = useRef<ContinuousState>("idle");     // the base state, read synchronously
  const rest = useRef<ContinuousState>("idle");    // the base state to return to after a timer or a bored spell
  const timerOn = useRef(false);
  const pending = useRef<PingoEvent | null>(null);
  const debounce = useRef<number | undefined>(undefined);

  const go = useCallback((next: ContinuousState) => { cur.current = next; setBase(next); }, []);
  // Enter a temporary base state (timer, bored, think) and remember where to return.
  const pushRest = useCallback((next: ContinuousState) => {
    if (cur.current !== "waiting" && cur.current !== "tense" && cur.current !== "bored" && cur.current !== "think") rest.current = cur.current;
    go(next);
  }, [go]);
  const popRest = useCallback(() => go(rest.current), [go]);

  const play = useCallback((r: ReactionState) => {
    // Alternate between a reaction and its variant: the same pose never comes twice in a row.
    const base: ReactionState = r === "happyB" ? "happy" : r === "oopsB" ? "oops" : r === "cheerB" ? "cheer" : r;
    const variant = VARIANT_OF[base];
    const chosen: ReactionState = variant ? (lastPose[base] === base ? variant : base) : base;
    if (variant) lastPose[base] = chosen;
    setOverlay(chosen);
    setNonce((n) => n + 1);
  }, []);

  const continuous = useCallback((event: PingoEvent) => {
    switch (event) {
      case "timerStart": timerOn.current = true; if (cur.current !== "waiting") pushRest("waiting"); return;
      case "timerLow": if (timerOn.current) { go("tense"); startTicks(); } return;
      case "timerEnd": timerOn.current = false; stopTicks(); if (cur.current === "waiting" || cur.current === "tense") popRest(); return;
      case "votingStart": pushRest("think"); return;
      case "votingEnd": if (cur.current === "think") popRest(); return;
      case "idleTooLong": if (cur.current === "idle") { pushRest("bored"); playSound("bored"); } return;
      case "playerActed": if (cur.current === "bored") popRest(); return;
      case "nightStart": if (cur.current !== "sleep") playSound("night"); go("sleep"); return;
      case "nightEnd": if (cur.current === "sleep") go("idle"); return;
    }
  }, [go, pushRest, popRest]);

  // The speech bubble: one at a time, rate limited, in the app's language (the lang passed in).
  const [bubble, setBubble] = useState<{ text: string; id: number; leaving: boolean } | null>(null);
  const lastBubble = useRef(0);
  const langRef = useRef(lang);
  langRef.current = lang;
  const bubbleTimers = useRef<number[]>([]);
  const say = useCallback((event: PingoEvent, name?: string) => {
    const key = BUBBLE_FOR[event];
    if (!key) return;
    const now = Date.now();
    if (now - lastBubble.current < BUBBLE_GAP_MS) return;
    const text = pickLine(key, langRef.current, name);
    if (!text) return;
    lastBubble.current = now;
    bubbleTimers.current.forEach((t) => window.clearTimeout(t));
    setBubble({ text, id: now, leaving: false });
    bubbleTimers.current = [
      window.setTimeout(() => setBubble((b) => (b ? { ...b, leaving: true } : b)), BUBBLE_MS - 300),
      window.setTimeout(() => setBubble(null), BUBBLE_MS),
    ];
  }, []);
  useEffect(() => () => bubbleTimers.current.forEach((t) => window.clearTimeout(t)), []);

  const react = useCallback((event: PingoEvent, name?: string) => {
    say(event, name);
    const sound = SOUND_FOR[event];
    if (sound) playSound(sound);
    if (!REACTION_FOR[event]) { continuous(event); return; }
    pending.current = event;
    if (debounce.current !== undefined) return;
    debounce.current = window.setTimeout(() => {
      debounce.current = undefined;
      const e = pending.current;
      pending.current = null;
      const r = e ? REACTION_FOR[e] : undefined;
      if (r) play(r);
    }, DEBOUNCE_MS);
  }, [continuous, play, say]);

  // A reaction ends: PingoHost calls this after REACTION_MS. The base state that is still active shows again.
  const back = useCallback(() => setOverlay(null), []);
  // Cheer holds on the results until reset() is called.
  const hold = useCallback((r: ReactionState) => play(r), [play]);
  // A new game or the lobby: back to the resting state.
  const reset = useCallback(() => { timerOn.current = false; go("idle"); rest.current = "idle"; setOverlay(null); }, [go]);

  useEffect(() => () => { if (debounce.current !== undefined) window.clearTimeout(debounce.current); }, []);

  const state: PingoState = overlay ?? base;
  // Dev panel: show a line for an event now, ignoring the three-second gap.
  const forceLine = useCallback((event: PingoEvent) => { lastBubble.current = 0; say(event); }, [say]);
  return { state, key: `${state}-${nonce}`, nonce, react, back, hold, reset, bubble, forceLine };
}
