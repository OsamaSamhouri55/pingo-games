import { useRef, useState } from "react";
import type { DrawHostView, DrawPlayerView } from "@pingo/game-drawing";
import type { STRINGS } from "./lib/i18n";
import { fmt, useCountdown } from "./ui";

// ارسم وخمّن (draw and guess). Drawings are normalised 0–1 coordinates so every screen draws them the same way.

type Strings = (typeof STRINGS)[keyof typeof STRINGS];
type Send = (msg: object) => void;

function Picture({ strokes, height = 320 }: { strokes: { points: [number, number][] }[]; height?: number }) {
  return (
    <svg viewBox="0 0 1 1" preserveAspectRatio="xMidYMid meet" style={{ width: "100%", height, background: "var(--color-text)", borderRadius: 12 }}>
      {strokes.map((s, i) => (
        <polyline key={i} points={s.points.map((p) => `${p[0]},${p[1]}`).join(" ")} fill="none" stroke="var(--color-on-accent)" strokeWidth={0.008} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  );
}

function Clock({ endsAt }: { endsAt: number }) {
  const { left, text } = useCountdown(endsAt);
  return <span className="timer small-timer">{left > 0 ? text : "0:00"}</span>;
}

export function DrawingTable({ view: v, t, send }: { view: DrawHostView; t: Strings; send: Send }) {
  const act = (action: string) => send({ type: "action", action });
  return (
    <section className="stack">
      <div className="scoreboard">
        {v.players.map((p) => (
          <div key={p.id} className={`score-chip ${p.drawing ? "active" : ""}`}>
            <span className="score-name">{p.name}</span>
            <span className="score-value">{p.score}</span>
          </div>
        ))}
      </div>
      {v.done ? (
        <p className="phase-title">🏆 {v.winners.map((w) => v.players.find((p) => p.id === w)?.name ?? "").join(" · ")}</p>
      ) : (
        <>
          <p className="big" style={{ margin: 0 }}>{fmt(t.drDrawing, { name: v.drawerName })} · <Clock endsAt={v.endsAt} /></p>
          <Picture strokes={v.strokes} />
          <div className="card stack">
            <p className="muted" style={{ margin: 0 }}>{t.drGuesses}</p>
            {v.guesses.map((g, i) => (
              <p key={i} className="tally"><strong>{g.name}</strong>: {g.correct ? t.drCorrect : g.text}</p>
            ))}
          </div>
          <div className="row-gap"><button className="ghost" onClick={() => act("skip")}>{t.drSkip}</button></div>
        </>
      )}
      <div className="row-gap">
        {v.done ? <button className="primary" onClick={() => send({ type: "endGame" })}>{t.backToLobby}</button>
          : <button className="ghost" onClick={() => act("end")}>{t.finish}</button>}
      </div>
    </section>
  );
}

export function DrawingPhone({ view: v, t, send }: { view: DrawPlayerView; t: Strings; send: Send }) {
  const canvas = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState<[number, number][]>([]);
  const [guess, setGuess] = useState("");
  const toXY = (e: React.PointerEvent): [number, number] => {
    const r = canvas.current!.getBoundingClientRect();
    return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))];
  };
  const endStroke = () => {
    if (current.length >= 2) send({ type: "action", action: "stroke", payload: { points: current } });
    setCurrent([]);
  };
  const act = (action: string) => send({ type: "action", action });

  if (v.done) return <p className="card big">🏆 {v.winners.map((w) => v.players.find((p) => p.id === w)?.name ?? "").join(" · ")}</p>;

  return (
    <div className="stack">
      {v.me.isDrawer && v.word ? (
        <>
          <p className="role" style={{ margin: 0 }}>{v.word.ar}</p>
          <p className="muted small" style={{ margin: 0 }}>{t.drYourWord}</p>
          <div
            ref={canvas}
            className="draw-pad"
            onPointerDown={(e) => { (e.target as Element).setPointerCapture(e.pointerId); setCurrent([toXY(e)]); }}
            onPointerMove={(e) => { if (e.buttons & 1) setCurrent((c) => (c.length ? [...c, toXY(e)] : c)); }}
            onPointerUp={endStroke}
            onPointerLeave={endStroke}
          >
            <Picture strokes={[...v.strokes, ...(current.length ? [{ points: current }] : [])]} height={320} />
          </div>
          <div className="row-gap">
            <button className="ghost" onClick={() => act("clear")}>{t.drClear}</button>
            <button className="ghost" onClick={() => act("skip")}>{t.drSkip}</button>
          </div>
        </>
      ) : (
        <>
          <p className="big" style={{ margin: 0 }}>{fmt(t.drDrawing, { name: v.drawerName })}</p>
          <Picture strokes={v.strokes} height={320} />
          <p className="muted small" style={{ margin: 0 }}>{t.drNoGuess}</p>
          <form className="row-gap" onSubmit={(e) => { e.preventDefault(); if (guess.trim()) { send({ type: "action", action: "guess", payload: { text: guess } }); setGuess(""); } }}>
            <input value={guess} maxLength={40} placeholder={t.drGuess} onChange={(e) => setGuess(e.target.value)} />
            <button className="primary" type="submit" disabled={!guess.trim()}>{t.send}</button>
          </form>
        </>
      )}
      <Clock endsAt={v.endsAt} />
    </div>
  );
}
