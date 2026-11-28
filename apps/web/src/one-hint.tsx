import { useState } from "react";
import type { HintHostView, HintPlayerView } from "@pingo/game-one-hint";
import type { STRINGS } from "./lib/i18n";
import { fmt } from "./ui";

// تلميح واحد (One Hint): one player guesses the word; everyone else gives one word as a clue.

type Strings = (typeof STRINGS)[keyof typeof STRINGS];
type Send = (msg: object) => void;

export function OneHintTable({ view: v, t, send }: { view: HintHostView; t: Strings; send: Send }) {
  const act = (action: string, payload?: object) => send({ type: "action", action, payload });
  return (
    <section className="stack">
      <div className="scoreboard">
        <div className="score-chip"><span className="score-name">{t.ohScore}</span><span className="score-value">{v.score}</span></div>
      </div>
      {v.done ? (
        <p className="phase-title">🏆 {v.score} / {v.rounds}</p>
      ) : (
        <div className="sj-card stack">
          <div className="row-between muted">
            <span>{fmt(t.ohRound, { i: v.round, n: v.rounds })}</span>
            <span>{fmt(t.ohGuesser, { name: v.guesserName })}</span>
          </div>
          {v.stage === "clues" && <p className="muted" style={{ margin: 0 }}>{fmt(t.ohIn, { n: v.cluesIn.length, total: v.givers })}</p>}
          {v.stage !== "clues" && (
            <div className="chips">
              {v.shown.length === 0 ? <span className="muted">—</span> : v.shown.map((c, i) => <span key={i} className="tag" style={{ fontSize: 26, padding: "8px 14px" }}>{c}</span>)}
            </div>
          )}
          {v.stage === "guess" && <p className="big" style={{ margin: 0 }}>{v.guess ? fmt(t.ohGuessed, { g: v.guess }) : t.ohWaitGuess}</p>}
          {v.stage === "judged" && v.word && <p className="sj-question" style={{ fontSize: 34 }}>{t.ohWord}: {v.word.ar}</p>}
        </div>
      )}
      <div className="row-gap">
        {!v.done && v.stage === "clues" && <button className="primary" onClick={() => act("reveal")}>{t.ohReveal}</button>}
        {!v.done && v.stage === "guess" && <>
          <button className="primary" onClick={() => act("judge", { correct: true })}>{t.ohRight}</button>
          <button className="ghost" onClick={() => act("judge", { correct: false })}>{t.ohWrong}</button>
        </>}
        {!v.done && v.stage === "judged" && <button className="primary" onClick={() => act("next")}>{t.ohNext}</button>}
        {v.done ? <button className="primary" onClick={() => send({ type: "endGame" })}>{t.backToLobby}</button>
          : <button className="ghost" onClick={() => act("end")}>{t.finish}</button>}
      </div>
    </section>
  );
}

export function OneHintPhone({ view: v, t, send }: { view: HintPlayerView; t: Strings; send: Send }) {
  const [text, setText] = useState("");
  if (v.done) return <p className="card big">🏆 {v.score} / {v.rounds}</p>;
  const sendClue = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean || /\s/.test(clean)) return;
    send({ type: "action", action: "clue", payload: { text: clean } });
    setText("");
  };
  return (
    <div className="stack">
      <p className="big" style={{ margin: 0 }}>{t.ohScore}: {v.score}</p>
      {v.me.isGuesser ? (
        <p className="card">{t.ohYouGuess}</p>
      ) : v.word && (
        <p className="sj-question" style={{ fontSize: 34 }}>{t.ohWord}: {v.word.ar}</p>
      )}
      {v.stage === "clues" && !v.me.isGuesser && (v.me.myClue === null ? (
        <form className="row-gap" onSubmit={sendClue}>
          <input value={text} maxLength={20} placeholder={t.ohGiveClue} onChange={(e) => setText(e.target.value)} style={{ minHeight: 48 }} />
          <button className="primary" type="submit" style={{ minHeight: 48 }} disabled={!text.trim() || /\s/.test(text.trim())}>{t.send}</button>
        </form>
      ) : <p className="muted big">{t.ohSent}</p>)}
      {v.stage === "clues" && v.me.isGuesser && <p className="muted big">{t.ohWaitClues}</p>}
      {v.stage !== "clues" && (
        <div className="chips">
          {v.shown.length === 0 ? <span className="muted">—</span> : v.shown.map((c, i) => <span key={i} className="tag" style={{ fontSize: 22 }}>{c}</span>)}
        </div>
      )}
      {v.stage === "guess" && v.me.isGuesser && (
        <form className="row-gap" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { send({ type: "action", action: "guess", payload: { text: text.trim() } }); setText(""); } }}>
          <input value={text} maxLength={30} placeholder={t.ohGuessPh} onChange={(e) => setText(e.target.value)} style={{ minHeight: 48 }} />
          <button className="primary" type="submit" style={{ minHeight: 48 }} disabled={!text.trim()}>{t.ohGuess}</button>
        </form>
      )}
      {v.stage === "guess" && !v.me.isGuesser && <p className="muted big">{t.ohWaitGuess}</p>}
    </div>
  );
}
