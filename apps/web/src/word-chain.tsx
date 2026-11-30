import { useEffect, useRef, useState } from "react";
import type { WordChainHostView, WordChainPlayerView } from "@pingo/game-word-chain";
import type { STRINGS } from "./lib/i18n";
import { PhaseBar, StateCard } from "./game-ui";
import { countOf, fmt, useCountdown } from "./ui";

// سلسلة الكلمات (word chain), design: wordchain. Players say the word out loud and type it.

type Strings = (typeof STRINGS)[keyof typeof STRINGS];
type Send = (msg: object) => void;
type View = WordChainHostView | WordChainPlayerView;

const lastWord = (v: View) => [...v.history].reverse().find((h) => h.ok)?.text ?? "";
const hearts = (n: number, max: number) => (
  <span className="hearts" aria-label={String(n)}>
    {Array.from({ length: Math.max(max, n) }, (_, i) => <span key={i} className={i < n ? "heart on" : "heart"}>♥</span>)}
  </span>
);

function Lives({ v }: { v: View }) {
  const max = Math.max(...v.players.map((p) => p.lives), 1);
  return (
    <div className="stack">
      {v.players.map((p) => (
        <div key={p.id} className={`card-row ${p.current ? "correct" : ""} ${p.playing ? "" : "out-row"}`}>
          <span className="name">{p.name}</span>{hearts(p.lives, max)}
        </div>
      ))}
    </div>
  );
}

export function WordChainTable({ view: v, t, send }: { view: WordChainHostView; t: Strings; send: Send }) {
  const act = (action: string) => send({ type: "action", action });
  const name = (id: string) => v.players.find((p) => p.id === id)?.name ?? "";
  const current = v.players.find((p) => p.current);
  const { left } = useCountdown(v.endsAt);
  // When the turn's time runs out, the big screen reports it once; the server checks the clock and takes a life.
  const sentFor = useRef(0);
  useEffect(() => {
    if (!v.done && left <= 0 && sentFor.current !== v.endsAt) {
      sentFor.current = v.endsAt;
      act("timeout");
    }
  });
  const word = lastWord(v);
  return (
    <section className="stack mafia-tv">
      <PhaseBar chip={v.done ? t.wcOver : t.wordChain} endsAt={v.done ? null : v.endsAt} t={t} />
      {v.done ? (
        <h2 className="tv-headline">🏆 {fmt(t.wcWins, { name: v.winner ? name(v.winner) : "—", word: word || "—" })}</h2>
      ) : (
        <>
          <p className="chain-word">{word || t.wcAnyWord}</p>
          <p className="muted" style={{ textAlign: "center", margin: 0 }}>
            {current ? fmt(t.wcTurnOf, { name: current.name }) : ""}{v.lastLetter ? ` · ${fmt(t.wcStarts, { letter: v.lastLetter })}` : ""}
          </p>
        </>
      )}
      <Lives v={v} />
      <div className="row-gap">
        {v.done ? <button className="primary" onClick={() => send({ type: "endGame" })}>{t.backToLobby}</button>
          : <button className="ghost" onClick={() => act("end")}>{t.finish}</button>}
      </div>
    </section>
  );
}

export function WordChainPhone({ view: v, t, send }: { view: WordChainPlayerView; t: Strings; send: Send }) {
  const [text, setText] = useState("");
  const me = v.players.find((p) => p.id === v.me.id);
  const current = v.players.find((p) => p.current);
  const last = v.history[v.history.length - 1];
  if (v.done) return <StateCard img="/pingo/pose-wave.svg" title={`🏆 ${v.winner ? v.players.find((p) => p.id === v.winner)?.name : ""}`} />;
  if (v.me.lives <= 0) return <StateCard img="/pingo/expr-sad.svg" title={t.wcOut} />;
  const word = lastWord(v);
  if (v.me.isMyTurn) {
    return (
      <div className="stack">
        <PhaseBar chip={t.wcYourTurnChip} endsAt={v.endsAt} t={t} />
        <div className="word-card"><span className="small">{t.wcStartWith}</span><strong className="chain-letter">{v.lastLetter ?? "✱"}</strong></div>
        <form className="stack" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { send({ type: "action", action: "word", payload: { text } }); setText(""); } }}>
          <input value={text} maxLength={30} placeholder={v.lastLetter ? fmt(t.wcTypeStarting, { letter: v.lastLetter }) : t.wcAnyWord} aria-label={v.lastLetter ? fmt(t.wcTypeStarting, { letter: v.lastLetter }) : t.wcAnyWord} onChange={(e) => setText(e.target.value)} />
          {word && <p className="muted small" style={{ margin: 0 }}>{fmt(t.wcPrevious, { word })}</p>}
          <button className="primary" type="submit" disabled={!text.trim()}>{t.send}</button>
        </form>
      </div>
    );
  }
  // My last go was a miss (wrong, repeated or out of time): show the life I lost.
  if (last && !last.ok && me && last.name === me.name) {
    return <StateCard img="/pingo/expr-sad.svg" title={t.wcLostLife} hint={fmt(t.wcLivesLeft, { lives: countOf(t.plural.life, v.me.lives) })} />;
  }
  return (
    <div className="stack">
      <PhaseBar chip={`${me?.name ?? ""} · ${"♥".repeat(v.me.lives)}`} t={t} />
      <h2 className="phone-title">{current ? fmt(t.wcTyping, { name: current.name }) : ""}</h2>
      {v.lastLetter && <p className="muted" style={{ margin: 0, textAlign: "center" }}>{fmt(t.wcStarts, { letter: v.lastLetter })}</p>}
      <p className="time-up-box" style={{ textAlign: "center" }}>{t.wcWaitTurn}</p>
      {word && <p className="muted small" style={{ margin: 0, textAlign: "center" }}>{fmt(t.wcCurrentWord, { word })}</p>}
    </div>
  );
}
