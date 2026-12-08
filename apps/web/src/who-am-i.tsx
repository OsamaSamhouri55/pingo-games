import type { WAIHostView, WAIPlayerView } from "@pingo/game-who-am-i";
import type { Lang, STRINGS } from "./lib/i18n";
import { useEffect, useRef, useState } from "react";
import { fmt, useCountdown, nd } from "./ui";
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
          <span key={p.id} className={`name-chip ${p.guessing ? "on" : ""} ${p.out ? "out" : ""}`}>{p.name} · {nd(p.score, t)}</span>
        ))}
      </div>
      {v.askMode === "typed" && <QuestionLog v={v} t={t} />}
      {v.lastGuess && (
        <p className="big" style={{ margin: 0 }}>{fmt(v.lastGuess.correct ? t.waGuessRight : t.waGuessWrong, { name: v.lastGuess.by, text: v.lastGuess.text, card: v.lastGuess.card.ar })}</p>
      )}
      {v.done ? (
        <p className="phase-title">🏆 {v.winners.map(name).join(" · ")}</p>
      ) : (
        <div className="phase day stack">
          <p className="big" style={{ margin: 0 }}>{fmt(t.waRound, { n: v.round })} / {nd(v.rounds, t)}</p>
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

// Typed mode: the questions this round with their answers.
function QuestionLog({ v, t }: { v: WAIHostView | WAIPlayerView; t: Strings }) {
  if (v.questions.length === 0) return null;
  return (
    <div className="stack">
      {v.questions.map((q, i) => (
        <div key={i} className="card-row">
          <span className="name">{fmt(t.waAsked, { from: q.from, to: q.to, text: q.text })}</span>
          <span>{q.answer === "yes" ? t.yes : q.answer === "no" ? t.no : "…"}</span>
        </div>
      ))}
    </div>
  );
}

export function WhoAmIPhone({ view: v, t, send }: { view: WAIPlayerView; t: Strings; send: Send }) {
  const act = (action: string) => send({ type: "action", action });
  const [askTo, setAskTo] = useState("");
  const [question, setQuestion] = useState("");
  const [hintTo, setHintTo] = useState("");
  const [hintText, setHintText] = useState("");
  const [guess, setGuess] = useState("");
  const typed = v.askMode === "typed";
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
      {typed && v.askedMe && (
        <div className="card stack" role="alert">
          <h2 className="phone-title">{fmt(t.waAsksYou, { from: v.askedMe.from, text: v.askedMe.text })}</h2>
          <p className="muted" style={{ margin: 0, textAlign: "center" }}>{t.waAnswerHonestly}</p>
          <div className="quick-bids" style={{ gridTemplateColumns: "1fr 1fr" }}>
            <button className="ghost" onClick={() => send({ type: "action", action: "answer", payload: { yes: true } })}>{t.yes}</button>
            <button className="ghost" onClick={() => send({ type: "action", action: "answer", payload: { yes: false } })}>{t.no}</button>
          </div>
        </div>
      )}
      {typed && v.me.isGuesser && (
        <form className="stack" onSubmit={(e) => { e.preventDefault(); if (guess.trim()) { send({ type: "action", action: "guess", payload: { text: guess } }); setGuess(""); } }}>
          <h2 className="phone-title">{t.waGuessYourCard}</h2>
          <input value={guess} maxLength={40} placeholder={t.waGuessPlaceholder} aria-label={t.waGuessPlaceholder} onChange={(e) => setGuess(e.target.value)} />
          <button className="primary" type="submit" disabled={!guess.trim()}>{t.drSendGuess}</button>
        </form>
      )}
      {typed && !v.me.isGuesser && !v.me.out && (
        v.myOpenQuestion ? <p className="muted big">{t.waWaitAnswer}</p> : (
          <form className="stack" onSubmit={(e) => { e.preventDefault(); if (askTo && question.trim()) { send({ type: "action", action: "ask", payload: { to: askTo, text: question } }); setQuestion(""); } }}>
            <label className="stepper-label" htmlFor="wai-to">{t.waAskWho}</label>
            <select id="wai-to" value={askTo} onChange={(e) => setAskTo(e.target.value)} className="select">
              <option value="">—</option>
              {v.cardsOfOthers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input value={question} maxLength={80} placeholder={t.waQuestionPlaceholder} onChange={(e) => setQuestion(e.target.value)} aria-label={t.waQuestionPlaceholder} />
            <button className="ghost" type="submit" disabled={!askTo || !question.trim()}>{t.waSendQuestion}</button>
          </form>
        )
      )}
      {typed && <QuestionLog v={v} t={t} />}
      {!typed && !v.me.out && (
        <div className="stack">
          <p className="muted" style={{ margin: 0, textAlign: "center" }}>{fmt(t.waQuestionsLeft, { n: v.me.questionsLeft })}</p>
          <button className="ghost" disabled={v.me.questionsLeft <= 0} onClick={() => act("tally")}>{t.waAskedOne}</button>
        </div>
      )}
      {v.teamHint && !v.me.out && !v.me.isGuesser && (
        <form className="stack" onSubmit={(e) => { e.preventDefault(); if (hintTo && hintText.trim()) { send({ type: "action", action: "hint", payload: { to: hintTo, text: hintText.trim() } }); setHintText(""); } }}>
          <label className="stepper-label" htmlFor="wai-hint-to">{t.waHintTo}</label>
          <select id="wai-hint-to" value={hintTo} onChange={(e) => setHintTo(e.target.value)} className="select">
            <option value="">—</option>
            {v.cardsOfOthers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input value={hintText} maxLength={20} placeholder={t.waHintOneWord} aria-label={t.waHintOneWord} onChange={(e) => setHintText(e.target.value)} />
          <button className="ghost" type="submit" disabled={!hintTo || !hintText.trim() || /\s/.test(hintText.trim())}>{t.waSendHint}</button>
        </form>
      )}
      {v.me.hints.length > 0 && (
        <div className="card stack">
          <p className="muted" style={{ margin: 0 }}>{t.waHintsAboutMe}</p>
          {v.me.hints.map((h, i) => <p key={i} className="big" style={{ margin: 0 }}>{h}</p>)}
        </div>
      )}
      {!typed && v.me.isGuesser && <p className="hint big">{t.waSayIt}</p>}
      {!v.me.isGuesser && v.guesser && <p className="muted big">{fmt(t.waGuessing, { name: guesserName })}</p>}
      <div className="phone-actions">
        {v.canKnow && <button className="primary" onClick={() => act("know")}>{t.waKnow}</button>}
      </div>
    </div>
  );
}
