import { useEffect, useRef, useState } from "react";
import type { LettersHostView, LettersPlayerView } from "@pingo/game-letters";
import type { STRINGS } from "./lib/i18n";
import { fmt, useCountdown } from "./ui";

// حروف (word tiles). A rack of seven letters; tap a letter, then the square to place it, then play.

type Strings = (typeof STRINGS)[keyof typeof STRINGS];
type Send = (msg: object) => void;
const SIZE = 15;

function Grid({ board, pending, onTap }: { board: (string | null)[][]; pending?: Map<string, string>; onTap?: (r: number, c: number) => void }) {
  return (
    <div className="lt-grid" style={{ gridTemplateColumns: `repeat(${SIZE}, 1fr)` }}>
      {board.flatMap((row, r) => row.map((cell, c) => {
        const key = `${r},${c}`;
        const shown = cell ?? pending?.get(key) ?? null;
        return (
          <button key={key} className={`lt-cell ${cell ? "taken" : ""} ${pending?.has(key) ? "pending" : ""} ${r === 7 && c === 7 ? "centre" : ""}`}
            disabled={!onTap || !!cell} onClick={() => onTap?.(r, c)}>{shown ?? ""}</button>
        );
      }))}
    </div>
  );
}

export function LettersTable({ view: v, t, send }: { view: LettersHostView; t: Strings; send: Send }) {
  const { left, text } = useCountdown(v.endsAt);
  // When the turn's time runs out, the big screen reports it once; the server checks the clock and passes the turn.
  const sentFor = useRef(0);
  useEffect(() => {
    if (!v.done && v.endsAt > 0 && left <= 0 && sentFor.current !== v.endsAt) {
      sentFor.current = v.endsAt;
      send({ type: "action", action: "timeout" });
    }
  });
  return (
    <section className="stack">
      {!v.done && v.endsAt > 0 && <p className="timer small-timer" aria-live="off">{text}</p>}
      <div className="scoreboard">
        {v.players.map((p) => (
          <div key={p.id} className={`score-chip ${p.turn ? "active" : ""}`}>
            <span className="score-name">{p.name}</span>
            <span className="score-value">{p.score}</span>
          </div>
        ))}
      </div>
      <Grid board={v.board} />
      <p className="muted">{fmt(t.ltBag, { n: v.bagLeft })}</p>
      <div className="card stack">
        {v.lastMoves.map((m, i) => <p key={i} className="tally"><strong>{m.name}</strong>: {m.words.join("، ")} (+{m.points})</p>)}
      </div>
      {v.done && <p className="phase-title">🏆 {v.winners.map((w) => v.players.find((p) => p.id === w)?.name ?? "").join(" · ")}</p>}
      <div className="row-gap">
        {v.done ? <button className="primary" onClick={() => send({ type: "endGame" })}>{t.backToLobby}</button> : null}
      </div>
    </section>
  );
}

export function LettersPhone({ view: v, t, send }: { view: LettersPlayerView; t: Strings; send: Send }) {
  const [picked, setPicked] = useState<number | null>(null);
  const [pending, setPending] = useState<{ row: number; col: number; ch: string; rackIndex: number }[]>([]);
  const used = new Set(pending.map((p) => p.rackIndex));
  const map = new Map(pending.map((p) => [`${p.row},${p.col}`, p.ch]));
  const tapSquare = (r: number, c: number) => {
    if (picked === null) return;
    setPending([...pending, { row: r, col: c, ch: v.me.rack[picked], rackIndex: picked }]);
    setPicked(null);
  };
  const play = () => {
    send({ type: "action", action: "play", payload: { placements: pending.map((p) => ({ row: p.row, col: p.col, ch: p.ch })) } });
    setPending([]);
  };
  if (v.done) return <p className="card big">🏆 {v.winners.map((w) => v.players.find((p) => p.id === w)?.name ?? "").join(" · ")}</p>;
  return (
    <div className="stack">
      <p className="muted" style={{ margin: 0 }}>{v.me.isMyTurn ? t.ltTapHint : fmt(t.ltTurn, { name: v.players.find((p) => p.turn)?.name ?? "" })}</p>
      <Grid board={v.board} pending={map} onTap={v.me.isMyTurn ? tapSquare : undefined} />
      <p className="big" style={{ margin: 0 }}>{t.ltRack}</p>
      <div className="lt-rack">
        {v.me.rack.map((ch, i) => (
          <button key={i} className={`lt-tile ${picked === i ? "picked" : ""}`} disabled={used.has(i) || !v.me.isMyTurn}
            onClick={() => setPicked(i)}>{used.has(i) ? "" : ch}</button>
        ))}
      </div>
      {v.me.isMyTurn && (
        <div className="row-gap">
          <button className="primary" disabled={pending.length === 0} onClick={play}>{t.ltPlay}</button>
          <button className="ghost" onClick={() => setPending([])}>{t.ltClear}</button>
          <button className="ghost" onClick={() => send({ type: "action", action: "pass" })}>{t.ltPass}</button>
        </div>
      )}
    </div>
  );
}
