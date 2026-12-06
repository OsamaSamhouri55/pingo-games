import { useEffect, useRef, useState } from "react";
import type { CharadesHostView, CharadesPlayerView } from "@pingo/game-charades";
import type { STRINGS } from "./lib/i18n";
import type { Lang } from "./lib/i18n";
import { fmt, useCountdown, showTeam, num } from "./ui";
import { PhaseBar, StateCard } from "./game-ui";

// مثّل (charades). The word is only ever sent to the acting player's phone.

type Strings = (typeof STRINGS)[keyof typeof STRINGS];
type Send = (msg: object) => void;


export function CharadesTable({ view: v, t, lang, send }: { view: CharadesHostView; t: Strings; lang: Lang; send: Send }) {
  const act = (action: string) => send({ type: "action", action });
  const turnTeam = v.teams.find((x) => x.id === v.turn);
  // Half the time has passed: the big screen reports it once; the server checks the clock and opens the hint.
  const { left } = useCountdown(v.endsAt);
  const sentFor = useRef(0);
  useEffect(() => {
    if (v.actor && !v.done && v.hintAt > 0 && v.hint === null && left <= v.endsAt - v.hintAt && sentFor.current !== v.endsAt) {
      sentFor.current = v.endsAt;
      act("hint");
    }
  });
  return (
    <section className="stack">
      <PhaseBar chip={t.charades} endsAt={v.actor && !v.done ? v.endsAt : null} t={t} />
      <div className="scoreboard">
        {v.teams.map((tm) => (
          <div key={tm.id} className={`score-chip ${tm.id === v.turn ? "active" : ""}`}>
            <span className="score-name">{tm.name}</span>
            <span className="score-value">{num(tm.score, t)}</span>
          </div>
        ))}
      </div>
      {v.done ? (
        <p className="phase-title">🏆 {v.winners.length === 1 ? showTeam(v.teams.find((x) => x.id === v.winners[0])?.name, t) : t.tie}</p>
      ) : v.actor ? (
        <div className="phase day stack">
          <p className="big" style={{ margin: 0 }}>{fmt(t.chActing, { name: v.actor })}</p>
          <p className="muted" style={{ margin: 0 }}>{t.chGuessing}: {turnTeam?.name}</p>
          {v.guessMode === "typed" && <GuessLog v={v} />}
          <div className="row-gap">
            <button className="primary" onClick={() => act("correct")}>{t.chCorrect}</button>
            <button className="ghost" onClick={() => act("pass")}>{t.chPass}</button>
          </div>
        </div>
      ) : (
        <div className="phase day stack">
          {v.lastGot && <p className="big" style={{ margin: 0 }}>{fmt(t.chGotIt, { name: v.lastGot.by, word: v.lastGot.word[lang] })}</p>}
          <p className="big" style={{ margin: 0 }}>{turnTeam?.name} · {v.turnsLeft}</p>
          <button className="primary" onClick={() => act("start")}>{t.startGame}</button>
        </div>
      )}
      <div className="row-gap">
        {v.done
          ? <button className="primary" onClick={() => send({ type: "endGame" })}>{t.backToLobby}</button>
          : <button className="ghost" onClick={() => act("end")}>{t.finish}</button>}
      </div>
    </section>
  );
}

// Typed guesses this turn, newest last; a right one is marked.
function GuessLog({ v }: { v: CharadesHostView | CharadesPlayerView }) {
  if (v.guesses.length === 0) return null;
  return (
    <div className="stack">
      {v.guesses.slice(-6).map((g, i) => (
        <div key={i} className={`card-row ${g.correct ? "correct" : ""}`}><span className="name">{g.name}</span><span>{g.text}{g.correct ? " ✓" : ""}</span></div>
      ))}
    </div>
  );
}

export function CharadesPhone({ view: v, t, lang, send }: { view: CharadesPlayerView; t: Strings; lang: Lang; send: Send }) {
  const me = v.teams.find((x) => x.id === v.me.teamId);
  const [guess, setGuess] = useState("");
  let body: React.ReactNode;
  if (v.done) body = <p className="card big">🏆 {v.winners.length === 1 ? showTeam(v.teams.find((x) => x.id === v.winners[0])?.name, t) : t.tie}</p>;
  else if (v.word) body = (
    <div className="word-card">
      <span className="small">{t.chYourWord}</span>
      <strong className="role">{v.word[lang]}</strong>
      <span className="small">{t.chWord}</span>
    </div>
  );
  else if (v.actor && v.guessMode === "typed" && v.canGuess) body = (
    <div className="stack">
      <h2 className="phone-title">{fmt(t.chActing, { name: v.actor })}</h2>
      <GuessLog v={v} />
      <form className="stack" onSubmit={(e) => { e.preventDefault(); if (guess.trim()) { send({ type: "action", action: "guess", payload: { text: guess } }); setGuess(""); } }}>
        <input value={guess} maxLength={40} placeholder={t.chTypeGuess} aria-label={t.chTypeGuess} onChange={(e) => setGuess(e.target.value)} />
        <button className="primary" type="submit" disabled={!guess.trim()}>{t.drSendGuess}</button>
      </form>
    </div>
  );
  else if (v.actor) body = <StateCard pose="wave" title={fmt(t.chActing, { name: v.actor })} hint={v.canGuess ? t.chGuessNow : undefined} />;
  else body = <StateCard pose="sleep" title={t.chWait} />;
  return (
    <div className="stack">
      <PhaseBar chip={me ? `${me.name} · ${num(me.score, t)}` : t.charades} endsAt={v.actor && !v.done ? v.endsAt : null} t={t} />
      {v.hint && <p className="card big" style={{ margin: 0, textAlign: "center" }}>{fmt(t.chHintShown, { letter: v.hint })}</p>}
      {body}
    </div>
  );
}
