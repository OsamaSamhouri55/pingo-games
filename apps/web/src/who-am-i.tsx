import type { WAIHostView, WAIPlayerView } from "@pingo/game-who-am-i";
import type { Lang, STRINGS } from "./lib/i18n";
import { useEffect, useRef } from "react";
import { fmt, useCountdown } from "./ui";
import { PhaseBar, StateCard } from "./game-ui";

// أنا مين (who am I). A player's own card is never sent to their phone.

type Strings = (typeof STRINGS)[Lang];
type Send = (msg: object) => void;

export function WhoAmITable({ view: v, t, send }: { view: WAIHostView; t: Strings; send: Send }) {
  const name = (id: string | null) => v.players.find((p) => p.id === id)?.name ?? "";
  const act = (action: string, payload?: object) => send({ type: "action", action, payload });
  const { left, text } = useCountdown(v.guessEndsAt);
  // When the guesser's time runs out, the big screen reports it once; the server checks the clock (a wrong guess).
  const sentFor = useRef(0);
  useEffect(() => {
    if (!v.done && v.guesser && v.guessEndsAt > 0 && left <= 0 && sentFor.current !== v.guessEndsAt) {
      sentFor.current = v.guessEndsAt;
      act("timeout");
    }
  });
  void text;
  return (
    <section className="stack mafia-tv">
      <PhaseBar chip={v.done ? t.waOver : fmt(t.waChip, { n: v.round, total: v.rounds })} endsAt={!v.done && v.guesser ? v.guessEndsAt : null} t={t} />
      <div className="name-chips">
        {v.players.map((p) => (
          <span key={p.id} className={`name-chip ${p.guessing ? "on" : ""} ${p.out ? "out" : ""}`}>{p.name} · {p.score}</span>
        ))}
      </div>
      {v.done ? (
        <p className="phase-title">🏆 {v.winners.map(name).join(" · ")}</p>
      ) : (
        <div className="phase day stack">
          <p className="big" style={{ margin: 0 }}>{fmt(t.waRound, { n: v.round })} / {v.rounds}</p>
          {v.guesser
            ? <>
                <p className="big" style={{ margin: 0 }}>{fmt(t.waGuessing, { name: name(v.guesser) })}</p>
                <div className="row-gap">
                  <button className="primary" onClick={() => act("judge", { correct: true })}>{t.waRight}</button>
                  <button className="ghost" onClick={() => act("judge", { correct: false })}>{t.waWrong}</button>
                </div>
              </>
            : <p className="muted" style={{ margin: 0 }}>{t.waWait}</p>}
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

export function WhoAmIPhone({ view: v, t, send }: { view: WAIPlayerView; t: Strings; send: Send }) {
  const act = (action: string) => send({ type: "action", action });
  const cardCards = v.cardsOfOthers;
  const guesserName = v.players.find((p) => p.id === v.guesser)?.name ?? "";
  if (v.done) return <StateCard img="/pingo/pose-wave.svg" title={`🏆 ${v.winners.map((w) => v.players.find((p) => p.id === w)?.name ?? "").join(" · ")}`} />;
  return (
    <div className="stack">
      <PhaseBar chip={fmt(t.waChip, { n: v.round, total: v.rounds })} endsAt={v.guesser ? v.guessEndsAt : null} t={t} />
      <h2 className="phone-title">{t.waHiddenTitle}</h2>
      <p className="muted" style={{ margin: 0, textAlign: "center" }}>{t.waHiddenHint}</p>
      <div className="card-rows">
        {cardCards.map((c) => (
          <div key={c.id} className="card-row"><span className="name">{c.name}</span><span className="card-tag">{c.card.ar}</span></div>
        ))}
        <div className="card-row"><span className="name">{t.you}</span><span className="card-tag">?</span></div>
      </div>
      {v.me.out && <p className="hint big">{t.waYouOut}</p>}
      {v.me.isGuesser && <p className="hint big">{t.waSayIt}</p>}
      {!v.me.isGuesser && v.guesser && <p className="muted big">{fmt(t.waGuessing, { name: guesserName })}</p>}
      <div className="phone-actions">
        {v.canKnow && <button className="primary" onClick={() => act("know")}>{t.waKnow}</button>}
      </div>
    </div>
  );
}
