import { useEffect, useRef, useState } from "react";
import type { WordChainHostView, WordChainPlayerView } from "@pingo/game-word-chain";
import type { STRINGS } from "./lib/i18n";
import { fmt, useCountdown } from "./ui";

// سلسلة الكلمات (word chain). Players say the word out loud and type it.

type Strings = (typeof STRINGS)[keyof typeof STRINGS];
type Send = (msg: object) => void;

export function WordChainTable({ view: v, t, send }: { view: WordChainHostView; t: Strings; send: Send }) {
  const act = (action: string) => send({ type: "action", action });
  const name = (id: string) => v.players.find((p) => p.id === id)?.name ?? "";
  const current = v.players.find((p) => p.current);
  const { left, text } = useCountdown(v.endsAt);
  // When the turn's time runs out, the big screen reports it once; the server checks the clock and takes a life.
  const sentFor = useRef(0);
  useEffect(() => {
    if (!v.done && left <= 0 && sentFor.current !== v.endsAt) {
      sentFor.current = v.endsAt;
      act("timeout");
    }
  });
  return (
    <section className="stack">
      <p className="sj-question" style={{ margin: 0 }}>{t.wcRule}</p>
      <div className="scoreboard">
        {v.players.map((p) => (
          <div key={p.id} className={`score-chip ${p.current ? "active" : ""} ${p.playing ? "" : "fl-out"}`}>
            <span className="score-name">{p.name}</span>
            <span className="score-value">{"❤".repeat(Math.max(0, p.lives))}</span>
          </div>
        ))}
      </div>
      {v.done ? (
        <p className="phase-title">🏆 {v.winner ? name(v.winner) : ""}</p>
      ) : (
        <div className="phase day stack">
          <p className="big" style={{ margin: 0 }}>{current ? fmt(t.wcTurnOf, { name: current.name }) : ""}</p>
          <p className="sj-hint" style={{ fontSize: 48 }}>{v.lastLetter ? fmt(t.wcStarts, { letter: v.lastLetter }) : t.wcAnyWord}</p>
          <p className="timer small-timer" aria-live="off">{text}</p>
        </div>
      )}
      <div className="card stack">
        {v.history.map((h, i) => (
          <p key={i} className="tally"><strong>{h.name}</strong>: {h.text || "—"} {h.ok ? "✅" : "❌"}</p>
        ))}
      </div>
      <div className="row-gap">
        {v.done ? <button className="primary" onClick={() => send({ type: "endGame" })}>{t.backToLobby}</button>
          : <button className="ghost" onClick={() => act("end")}>{t.finish}</button>}
      </div>
    </section>
  );
}

export function WordChainPhone({ view: v, t, send }: { view: WordChainPlayerView; t: Strings; send: Send }) {
  const [text, setText] = useState("");
  if (v.done) return <p className="card big">🏆 {v.winner ? v.players.find((p) => p.id === v.winner)?.name : ""}</p>;
  if (v.me.lives <= 0) return <p className="card big">{t.wcOut}</p>;
  return (
    <div className="stack">
      <p className="big" style={{ margin: 0 }}>{"❤".repeat(v.me.lives)} {t.wcLives}</p>
      <p className="sj-hint" style={{ fontSize: 40 }}>{v.lastLetter ? fmt(t.wcStarts, { letter: v.lastLetter }) : t.wcAnyWord}</p>
      {v.me.isMyTurn ? (
        <form className="row-gap" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { send({ type: "action", action: "word", payload: { text } }); setText(""); } }}>
          <input value={text} maxLength={30} placeholder={t.wcYourTurn} onChange={(e) => setText(e.target.value)} />
          <button className="primary" type="submit" disabled={!text.trim()}>{t.send}</button>
        </form>
      ) : (
        <p className="card">{t.wcRule}</p>
      )}
    </div>
  );
}
