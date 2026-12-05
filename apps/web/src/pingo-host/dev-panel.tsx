import type { PingoEvent } from "./index";

// Dev builds only: a row of buttons that fire each Pingo event on the TV, to test the states by hand.
// import.meta.env.DEV is false in production builds, so nothing renders there.
const EVENTS: PingoEvent[] = [
  "playerJoined", "gameStart", "answerCorrect", "teamScored", "answerWrong", "timeUp", "roundWinner", "gameWinner",
  "timerStart", "timerLow", "timerEnd", "votingStart", "votingEnd", "idleTooLong", "playerActed", "nightStart", "nightEnd",
];

// Lines the bubble can show (the keys of lines.json, as events).
const LINE_EVENTS: PingoEvent[] = [
  "playerJoined", "gameStart", "answerCorrect", "answerWrong", "timeUp", "timerLow", "votingStart", "idleTooLong", "nightStart", "roundWinner",
];

export function DevPingoPanel({ react, force }: { react: (event: PingoEvent) => void; force: (event: PingoEvent) => void }) {
  if (!import.meta.env.DEV) return null;
  return (
    // Collapsed by default, so it never covers the controls of the game screen.
    <details aria-label="Pingo events (dev only)"
      style={{ position: "fixed", insetInlineEnd: 8, insetBlockEnd: 8, zIndex: 50, maxWidth: 360, fontSize: 12, background: "var(--color-surface)", border: "2px solid var(--color-border-strong)", borderRadius: 10, padding: 6 }}>
      <summary style={{ cursor: "pointer", fontWeight: 700 }}>Pingo events (dev)</summary>
      <div role="group" aria-label="Pingo events (dev only)" style={{ display: "flex", flexWrap: "wrap", gap: 4, maxWidth: 340, paddingTop: 6 }}>
      {EVENTS.map((e) => (
        <button key={e} type="button" onClick={() => react(e)} style={{ fontSize: 11, padding: "3px 6px", minHeight: 0 }}>{e}</button>
      ))}
      {LINE_EVENTS.map((e) => (
        <button key={"line-" + e} type="button" onClick={() => force(e)} style={{ fontSize: 11, padding: "3px 6px", minHeight: 0, borderStyle: "dashed" }}>line: {e}</button>
      ))}
      </div>
    </details>
  );
}
