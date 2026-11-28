import type { CharadesHostView, CharadesPlayerView } from "@pingo/game-charades";
import type { STRINGS } from "./lib/i18n";
import { fmt } from "./ui";
import { PhaseBar, StateCard } from "./game-ui";

// مثّل (charades). The word is only ever sent to the acting player's phone.

type Strings = (typeof STRINGS)[keyof typeof STRINGS];
type Send = (msg: object) => void;


export function CharadesTable({ view: v, t, send }: { view: CharadesHostView; t: Strings; send: Send }) {
  const act = (action: string) => send({ type: "action", action });
  const turnTeam = v.teams.find((x) => x.id === v.turn);
  return (
    <section className="stack">
      <PhaseBar chip={t.charades} endsAt={v.actor && !v.done ? v.endsAt : null} t={t} />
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
    <div className="word-card">
      <span className="small">{t.chYourWord}</span>
      <strong className="role">{v.word.ar}</strong>
      <span className="small">{t.chWord}</span>
    </div>
  );
  else if (v.actor) body = <StateCard img="/pingo/pose-wave.svg" title={fmt(t.chActing, { name: v.actor })} hint={v.canGuess ? t.chGuessNow : undefined} />;
  else body = <StateCard img="/pingo/pose-sleep.svg" title={t.chWait} />;
  return (
    <div className="stack">
      <PhaseBar chip={me ? `${me.name} · ${me.score}` : t.charades} endsAt={v.actor && !v.done ? v.endsAt : null} t={t} />
      {body}
    </div>
  );
}
