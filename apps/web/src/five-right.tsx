import { useEffect, useRef, useState } from "react";
import type { FiveHostView, FivePlayerView } from "@pingo/game-five-right";
import type { STRINGS } from "./lib/i18n";
import { fmt, useCountdown, showTeam, num } from "./ui";
import { PhaseBar } from "./game-ui";
import { teamText } from "./lib/team-colour";

// خمسة صح (five right): teams type answers to the prompt; each new correct answer scores a point.

type Strings = (typeof STRINGS)[keyof typeof STRINGS];
type Send = (msg: object) => void;
const COLOURS = ["var(--color-team-1)", "var(--color-team-2)", "var(--color-team-3)", "var(--color-team-4)", "var(--color-team-5)", "var(--color-team-6)"];


export function FiveRightTable({ view: v, t, send }: { view: FiveHostView; t: Strings; send: Send }) {
  const act = (action: string) => send({ type: "action", action });
  // Halfway through the prompt's time: the big screen reports it once; the server checks the clock and opens the hint.
  const { left } = useCountdown(v.endsAt);
  const sentFor = useRef(0);
  useEffect(() => {
    if (!v.done && v.prompt && v.hint === null && v.hintAt > 0 && left <= v.endsAt - v.hintAt && sentFor.current !== v.endsAt) {
      sentFor.current = v.endsAt;
      act("hint");
    }
  });
  return (
    <section className="stack mafia-tv">
      <PhaseBar chip={v.done ? t.frOver : fmt(t.frChip, { i: v.promptNumber, n: v.promptsTotal })} endsAt={v.done ? null : v.endsAt} t={t} />
      {v.done ? (
        <p className="phase-title">🏆 {v.winners.length === 1 ? showTeam(v.teams.find((x) => x.id === v.winners[0])?.name, t) : t.tie}</p>
      ) : v.prompt ? (
        <div className="stack">
          <h2 className="tv-headline" style={{ textAlign: "center", margin: 0 }}>{v.prompt.ar}</h2>
          <p className="muted" style={{ margin: 0 }}>{fmt(t.frFound, { n: v.prompt.shown.length, total: v.target })}</p>
          {v.hint && <p className="card big" style={{ margin: 0, textAlign: "center" }}>{fmt(t.frHintShown, { letter: v.hint })}</p>}
          <div className="chips">
            {v.prompt.shown.map((s) => <span key={s.index} className="tag" style={{ fontSize: 22, padding: "6px 12px" }}>{s.text}</span>)}
          </div>
        </div>
      ) : null}
      <div className="stack">
        {v.teams.map((tm) => (
          <div key={tm.id} className="card-row"><span className="name" style={{ color: teamText(COLOURS[tm.colour]) }}>{showTeam(tm.name, t)}</span><span className="stepper-value">{num(tm.score, t)}</span></div>
        ))}
      </div>
      <div className="row-gap">
        {!v.done && <button className="primary" onClick={() => act("next")}>{t.frNext}</button>}
        {v.done ? <button className="primary" onClick={() => send({ type: "endGame" })}>{t.backToLobby}</button>
          : <button className="ghost" onClick={() => act("end")}>{t.finish}</button>}
      </div>
    </section>
  );
}

export function FiveRightPhone({ view: v, t, send }: { view: FivePlayerView; t: Strings; send: Send }) {
  const [text, setText] = useState("");
  const me = v.teams.find((x) => x.id === v.me.teamId);
  if (v.done) return <p className="card big">🏆 {v.winners.length === 1 ? showTeam(v.teams.find((x) => x.id === v.winners[0])?.name, t) : t.tie}</p>;
  return (
    <div className="stack">
      <PhaseBar chip={me ? `${me.name} · ${num(me.score, t)} ${t.frScore}` : t.fiveRight} endsAt={v.endsAt} t={t} />
      {v.prompt && <div className="prompt-card">{v.prompt.ar}</div>}
      {v.prompt && <p className="muted" style={{ margin: 0, textAlign: "center" }}>{fmt(t.frFound, { n: v.prompt.shown.length, total: v.prompt.total })}</p>}
      <form className="row-gap" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { send({ type: "action", action: "answer", payload: { text } }); setText(""); } }}>
        <input value={text} maxLength={40} placeholder={t.frType} aria-label={t.frType} onChange={(e) => setText(e.target.value)} />
        <button className="primary" type="submit" disabled={!text.trim()}>{t.send}</button>
      </form>
    </div>
  );
}
