import { useState } from "react";
import type { FiveHostView, FivePlayerView } from "@pingo/game-five-right";
import type { STRINGS } from "./lib/i18n";
import { fmt, useCountdown } from "./ui";

// خمسة صح (five right): teams type answers to the prompt; each new correct answer scores a point.

type Strings = (typeof STRINGS)[keyof typeof STRINGS];
type Send = (msg: object) => void;
const COLOURS = ["var(--color-team-1)", "var(--color-team-2)", "var(--color-team-3)", "var(--color-team-4)", "var(--color-team-5)", "var(--color-team-6)"];

function Clock({ endsAt }: { endsAt: number }) {
  const { left, text } = useCountdown(endsAt);
  return <span className="timer small-timer">{left > 0 ? text : "0:00"}</span>;
}

export function FiveRightTable({ view: v, t, send }: { view: FiveHostView; t: Strings; send: Send }) {
  const act = (action: string) => send({ type: "action", action });
  return (
    <section className="stack">
      <div className="scoreboard">
        {v.teams.map((tm) => (
          <div key={tm.id} className="score-chip" style={{ borderColor: COLOURS[tm.colour] }}>
            <span className="score-name" style={{ color: COLOURS[tm.colour] }}>{tm.name}</span>
            <span className="score-value">{tm.score}</span>
          </div>
        ))}
      </div>
      {v.done ? (
        <p className="phase-title">🏆 {v.winners.length === 1 ? v.teams.find((x) => x.id === v.winners[0])?.name : t.tie}</p>
      ) : v.prompt ? (
        <div className="sj-card stack">
          <div className="row-between muted"><span>{fmt(t.frOf, { i: v.promptNumber, n: v.promptsTotal })}</span><Clock endsAt={v.endsAt} /></div>
          <p className="sj-question">{v.prompt.ar}</p>
          <p className="muted" style={{ margin: 0 }}>{fmt(t.frFound, { n: v.prompt.shown.length, total: v.prompt.total })}</p>
          <div className="chips">
            {v.prompt.shown.map((s) => <span key={s.index} className="tag" style={{ fontSize: 22, padding: "6px 12px" }}>{s.text}</span>)}
          </div>
        </div>
      ) : null}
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
  if (v.done) return <p className="card big">🏆 {v.winners.length === 1 ? v.teams.find((x) => x.id === v.winners[0])?.name : t.tie}</p>;
  return (
    <div className="stack">
      {me && <p className="big" style={{ margin: 0, color: COLOURS[me.colour] }}>{me.name} · {me.score} {t.frScore}</p>}
      {v.prompt && <p className="sj-question" style={{ fontSize: 30 }}>{v.prompt.ar}</p>}
      <form className="row-gap" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { send({ type: "action", action: "answer", payload: { text } }); setText(""); } }}>
        <input value={text} maxLength={40} placeholder={t.frType} onChange={(e) => setText(e.target.value)} />
        <button className="primary" type="submit" disabled={!text.trim()}>{t.send}</button>
      </form>
      <Clock endsAt={v.endsAt} />
    </div>
  );
}
