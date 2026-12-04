import { useEffect, useRef, useState } from "react";
import type { DrawHostView, DrawPlayerView, StrokeColor } from "@pingo/game-drawing";
import type { STRINGS } from "./lib/i18n";
import { PhaseBar } from "./game-ui";
import { fmt, useCountdown, nd } from "./ui";

// ارسم وخمّن (draw and guess), design: drawing. Drawings are normalised 0–1 coordinates so every screen draws them
// the same way. The drawer picks a pen colour (or the eraser), can undo and clear.

type Strings = (typeof STRINGS)[keyof typeof STRINGS];
type Send = (msg: object) => void;
type Stroke = { points: [number, number][]; color?: StrokeColor };

const PEN: Record<StrokeColor, string> = {
  ink: "var(--color-on-accent)", red: "var(--color-primary)", green: "var(--color-success)", gold: "var(--color-accent)", erase: "var(--color-paper)",
};
const PENS: StrokeColor[] = ["ink", "red", "green", "gold"];

function Picture({ strokes, height = 320 }: { strokes: Stroke[]; height?: number }) {
  return (
    <svg className="draw-paper" viewBox="0 0 1 1" preserveAspectRatio="xMidYMid meet" style={{ width: "100%", height }}>
      {strokes.map((s, i) => (
        <polyline key={i} points={s.points.map((p) => `${p[0]},${p[1]}`).join(" ")} fill="none"
          stroke={PEN[s.color ?? "ink"]} strokeWidth={s.color === "erase" ? 0.04 : 0.01} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  );
}

export function DrawingTable({ view: v, t, lang, send }: { view: DrawHostView; t: Strings; lang: "ar" | "en"; send: Send }) {
  const act = (action: string) => send({ type: "action", action });
  // Half the time has passed: the big screen reports it once; the server checks the clock and opens the hint.
  const { left } = useCountdown(v.endsAt);
  const sentFor = useRef(0);
  useEffect(() => {
    if (!v.done && v.hint === null && v.hintAt > 0 && left <= v.endsAt - v.hintAt && sentFor.current !== v.endsAt) {
      sentFor.current = v.endsAt;
      act("hint");
    }
  });
  if (v.done) {
    return (
      <section className="stack">
        <p className="phase-title">🏆 {v.winners.map((w) => v.players.find((p) => p.id === w)?.name ?? "").join(" · ")}</p>
        <button className="primary" onClick={() => send({ type: "endGame" })}>{t.backToLobby}</button>
      </section>
    );
  }
  return (
    <section className="stack mafia-tv">
      <PhaseBar chip={fmt(t.drChipTv, { name: v.drawerName })} endsAt={v.endsAt} t={t} />
      {v.hint && <p className="card big" style={{ margin: 0, textAlign: "center" }}>{fmt(t.drHintShown, { letter: v.hint })}</p>}
      <div className="draw-tv">
        <Picture strokes={v.strokes} height={420} />
        <div className="stack">
          {v.guesses.length === 0 && <p className="muted">{t.drGuesses}</p>}
          {v.guesses.map((g, i) => (
            <div key={i} className={`card-row ${g.correct ? "correct" : ""}`}>
              <span className="name">{g.name}</span><span>{g.correct ? "✓" : g.text}</span>
            </div>
          ))}
          <div className="name-chips">
            {v.players.map((p) => <span key={p.id} className={`name-chip ${p.drawing ? "on" : ""}`}>{p.name} · {nd(p.score, t)}</span>)}
          </div>
        </div>
      </div>
      <div className="row-gap">
        <button className="ghost" onClick={() => act("skip")}>{t.drSkip}</button>
        <button className="ghost" onClick={() => act("end")}>{t.finish}</button>
      </div>
    </section>
  );
}

export function DrawingPhone({ view: v, t, lang, send }: { view: DrawPlayerView; t: Strings; lang: "ar" | "en"; send: Send }) {
  const canvas = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState<[number, number][]>([]);
  const [pen, setPen] = useState<StrokeColor>("ink");
  const [started, setStarted] = useState(false);
  const [guess, setGuess] = useState("");
  // Keyboard route (A11Y-010): arrows move a cursor, Space starts or ends a line, Escape cancels. Same stroke data as the pointer.
  const [cursor, setCursor] = useState<[number, number]>([0.5, 0.5]);
  const [keyDrawing, setKeyDrawing] = useState(false);
  // a new word: show the word card again before drawing
  useEffect(() => { setStarted(false); setPen("ink"); }, [v.word?.en]);
  const toXY = (e: React.PointerEvent): [number, number] => {
    const r = canvas.current!.getBoundingClientRect();
    return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))];
  };
  const endStroke = () => {
    if (current.length >= 2) send({ type: "action", action: "stroke", payload: { points: current, color: pen } });
    setCurrent([]);
  };
  const act = (action: string) => send({ type: "action", action });
  const penName: Record<StrokeColor, string> = { ink: t.drInk, red: t.drRed, green: t.drGreen, gold: t.drGold, erase: t.drEraser };

  if (v.done) return <p className="card big">🏆 {v.winners.map((w) => v.players.find((p) => p.id === w)?.name ?? "").join(" · ")}</p>;

  if (v.me.isDrawer && v.word) {
    if (!started) {
      return (
        <div className="stack">
          <PhaseBar chip={t.drChipDraw} endsAt={v.endsAt} t={t} />
          <div className="word-card"><strong className="role">{v.word[lang]}</strong><span className="small">{t.drWordHint}</span></div>
          <button className="primary" onClick={() => setStarted(true)}>{t.drStart}</button>
        </div>
      );
    }
    return (
      <div className="stack">
        <PhaseBar chip={`${t.drChipDraw} · ${v.word[lang]}`} endsAt={v.endsAt} t={t} />
        <div ref={canvas} className="draw-pad" tabIndex={0} role="application" aria-label={`${t.drPadName}. ${t.drPadHelp}`}
          onKeyDown={(e) => {
            const step = 0.02;
            const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
            const d = moves[e.key];
            if (d) {
              e.preventDefault();
              const next: [number, number] = [Math.min(1, Math.max(0, cursor[0] + d[0])), Math.min(1, Math.max(0, cursor[1] + d[1]))];
              setCursor(next);
              if (keyDrawing) setCurrent((c) => [...c, next]);
            } else if (e.key === " " || e.key === "Enter") {
              e.preventDefault();
              if (!keyDrawing) { setKeyDrawing(true); setCurrent([cursor]); }
              else { setKeyDrawing(false); endStroke(); }
            } else if (e.key === "Escape" && keyDrawing) {
              setKeyDrawing(false); setCurrent([]);
            }
          }}
          onPointerDown={(e) => { (e.target as Element).setPointerCapture(e.pointerId); setCurrent([toXY(e)]); }}
          onPointerMove={(e) => { if (e.buttons & 1) setCurrent((c) => (c.length ? [...c, toXY(e)] : c)); }}
          onPointerUp={endStroke} onPointerLeave={endStroke}>
          <Picture strokes={[...v.strokes, ...(current.length ? [{ points: current, color: pen }] : [])]} height={340} />
          <span className="draw-cursor" aria-hidden="true" style={{ left: `${cursor[0] * 100}%`, top: `${cursor[1] * 100}%` }} />
        </div>
        <div className="draw-tools" role="toolbar" aria-label={t.drTools}>
          {PENS.map((c) => (
            <button key={c} className={`pen-dot ${pen === c ? "on" : ""}`} style={{ background: PEN[c] }} aria-pressed={pen === c} aria-label={penName[c]} onClick={() => setPen(c)} />
          ))}
          <button className={`ghost tool ${pen === "erase" ? "on" : ""}`} aria-pressed={pen === "erase"} onClick={() => setPen("erase")}>{t.drEraser}</button>
          <button className="ghost tool" onClick={() => act("undo")}>{t.drUndo}</button>
          <button className="ghost tool" onClick={() => act("clear")}>{t.drClear}</button>
        </div>
        <button className="ghost" onClick={() => act("skip")}>{t.drSkip}</button>
      </div>
    );
  }
  return (
    <div className="stack">
      <PhaseBar chip={t.drChipGuess} endsAt={v.endsAt} t={t} />
      <p className="muted" style={{ margin: 0, textAlign: "center" }}>{fmt(t.drDrawing, { name: v.drawerName })}</p>
      {v.hint && <p className="card big" style={{ margin: 0, textAlign: "center" }}>{fmt(t.drHintShown, { letter: v.hint })}</p>}
      <Picture strokes={v.strokes} height={300} />
      <form className="stack" onSubmit={(e) => { e.preventDefault(); if (guess.trim()) { send({ type: "action", action: "guess", payload: { text: guess } }); setGuess(""); } }}>
        <input value={guess} maxLength={40} placeholder={t.drGuess} aria-label={t.drGuess} onChange={(e) => setGuess(e.target.value)} />
        <button className="primary" type="submit" disabled={!guess.trim()}>{t.drSendGuess}</button>
      </form>
      <p className="muted small" style={{ margin: 0 }}>{t.drNoGuess}</p>
    </div>
  );
}
