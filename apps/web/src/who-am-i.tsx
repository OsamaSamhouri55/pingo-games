import type { WAIHostView, WAIPlayerView } from "@pingo/game-who-am-i";
import type { Lang, STRINGS } from "./lib/i18n";
import { useEffect, useRef } from "react";
import { fmt, useCountdown } from "./ui";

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
  return (
    <section className="stack">
      <div className="scoreboard">
        {v.players.map((p) => (
          <div key={p.id} className={`score-chip ${p.guessing ? "active" : ""} ${p.out ? "fl-out" : ""}`}>
            <span className="score-name">{p.name}</span>
            <span className="score-value">{p.score}</span>
          </div>
        ))}
      </div>
      {!v.done && v.guesser && v.guessEndsAt > 0 && <p className="timer small-timer" aria-live="off">{text}</p>}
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
  return (
    <div className="stack">
      {v.done && <p className="card big">🏆 {v.winners.map((w) => v.players.find((p) => p.id === w)?.name ?? "").join(" · ")}</p>}
      {!v.done && (
        <>
          <p className="muted" style={{ margin: 0 }}>{fmt(t.waRound, { n: v.round })} / {v.rounds}</p>
          {v.me.out && <p className="card big">{t.waYouOut}</p>}
          {!v.me.out && <p className="card">{t.waWait}</p>}
          {v.canKnow && <button className="buzz" style={{ fontSize: 28 }} onClick={() => act("know")}>{t.waKnow}</button>}
          {v.guesser && <p className="card big">{fmt(t.waGuessing, { name: v.players.find((p) => p.id === v.guesser)?.name ?? "" })}</p>}
          <div className="card stack">
            <p className="muted" style={{ margin: 0 }}>{t.waCardsOfOthers}</p>
            {cardCards.map((c) => (
              <p key={c.id} className="big" style={{ margin: "4px 0" }}><strong>{c.name}</strong>: {c.card.ar}</p>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
