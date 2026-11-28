import type { CharadesHostView, CharadesPlayerView } from "@pingo/game-charades";
import type { STRINGS } from "./lib/i18n";
import { fmt, useCountdown } from "./ui";

// مثّل (charades). The word is only ever sent to the acting player's phone.

type Strings = (typeof STRINGS)[keyof typeof STRINGS];
type Send = (msg: object) => void;

function Clock({ endsAt, t }: { endsAt: number; t: Strings }) {
  const { left, text } = useCountdown(endsAt);
  return <span className="timer small-timer">{endsAt === 0 ? "" : left > 0 ? text : t.timeUp}</span>;
}

export function CharadesTable({ view: v, t, send }: { view: CharadesHostView; t: Strings; send: Send }) {
  const act = (action: string) => send({ type: "action", action });
  const turnTeam = v.teams.find((x) => x.id === v.turn);
  return (
    <section className="stack">
      <div className="scoreboard">
        {v.teams.map((tm) => (
          <div key={tm.id} className={`score-chip ${tm.id === v.turn ? "active" : ""}`}>
            <span className="score-name">{tm.name}</span>
            <span className="score-value">{tm.score}</span>
          </div>
        ))}
      </div>
      {v.done ? (
        <p className="phase-title">🏆 {v.winners.length === 1 ? v.teams.find((x) => x.id === v.winners[0])?.name : t.tie}</p>
      ) : v.actor ? (
        <div className="phase day stack">
          <p className="big" style={{ margin: 0 }}>{fmt(t.chActing, { name: v.actor })}</p>
          <p className="muted" style={{ margin: 0 }}>{t.chGuessing}: {turnTeam?.name}</p>
          <Clock endsAt={v.endsAt} t={t} />
          <div className="row-gap">
            <button className="primary" onClick={() => act("correct")}>{t.chCorrect}</button>
            <button className="ghost" onClick={() => act("pass")}>{t.chPass}</button>
          </div>
        </div>
      ) : (
        <div className="phase day stack">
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

export function CharadesPhone({ view: v, t }: { view: CharadesPlayerView; t: Strings; send: Send }) {
  const me = v.teams.find((x) => x.id === v.me.teamId);
  let body: React.ReactNode;
  if (v.done) body = <p className="card big">🏆 {v.winners.length === 1 ? v.teams.find((x) => x.id === v.winners[0])?.name : t.tie}</p>;
  else if (v.word) body = (
    <div className="card stack">
      <p className="muted" style={{ margin: 0 }}>{t.chYourWord}</p>
      <p className="role" style={{ margin: 0 }}>{v.word.ar}</p>
      <p className="muted small" style={{ margin: 0 }}>{t.chWord}</p>
    </div>
  );
  else if (v.actor && v.canGuess) body = <p className="card big">{fmt(t.chActing, { name: v.actor })} · {t.chGuessNow}</p>;
  else if (v.actor) body = <p className="card big">{fmt(t.chActing, { name: v.actor })}</p>;
  else body = <p className="card big">{t.chWait}</p>;
  return (
    <div className="stack">
      {me && <p className="big" style={{ margin: 0 }}>{me.name} · {me.score}</p>}
      {body}
      {v.actor && !v.done && <Clock endsAt={v.endsAt} t={t} />}
    </div>
  );
}
