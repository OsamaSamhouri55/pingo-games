import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { ScaleHostView, ScalePlayerView } from "@pingo/game-scale";
import type { STRINGS } from "./lib/i18n";
import { countOf, fmt, useCountdown, nd } from "./ui";

// المقياس (The Scale): a secret target on a line between two words. The giver says a clue; both teams place a marker.

type Strings = (typeof STRINGS)[keyof typeof STRINGS];
type Send = (msg: object) => void;
const COLOURS = ["var(--color-team-1)", "var(--color-team-2)", "var(--color-team-3)", "var(--color-team-4)", "var(--color-team-5)", "var(--color-team-6)"];
// Team names as text use the text shades (A11Y-002).
const TEXT_COLOURS = COLOURS.map((_, i) => `var(--color-team-${i + 1}-text)`);

// A line from the left word (0) to the right word (100), with optional markers.
// Markers are placed from the inline start edge (--at), so they follow the page direction like the words (A11Y-001).
export function ScaleLine({ left, right, marks }: { left: string; right: string; marks: { at: number; colour: string; label?: string }[] }) {
  return (
    <div className="scale-line" aria-hidden={false}>
      <div className="scale-words"><span>{left}</span><span>{right}</span></div>
      <div className="scale-track">
        {marks.map((m, i) => (
          <span key={i} className="scale-mark" role={m.label ? "img" : undefined} aria-label={m.label} style={{ "--at": `${m.at}%`, background: m.colour } as CSSProperties} title={m.label} />
        ))}
      </div>
    </div>
  );
}

// The third the target is in, as words (the hint).
const thirdName = (t: Strings, third: "left" | "middle" | "right") => (third === "left" ? t.scThirdLeft : third === "middle" ? t.scThirdMiddle : t.scThirdRight);

export function ScaleTable({ view: v, t, lang, send }: { view: ScaleHostView; t: Strings; lang: "ar" | "en"; send: Send }) {
  const act = (action: string) => send({ type: "action", action });
  // The markers' time: the big screen reports the timeout and the half-way hint once each; the server checks the clock.
  const { left, text } = useCountdown(v.endsAt);
  const sentTimeout = useRef(0);
  const sentHint = useRef(0);
  useEffect(() => {
    if (v.stage !== "guess" || !v.endsAt) return;
    if (left <= 0 && sentTimeout.current !== v.endsAt) { sentTimeout.current = v.endsAt; act("timeout"); }
    else if (v.hint === null && v.hintAt > 0 && left <= v.endsAt - v.hintAt && sentHint.current !== v.endsAt) { sentHint.current = v.endsAt; act("hint"); }
  });
  const words = v.spectrum ? (lang === "en" ? v.spectrum.en : v.spectrum.ar) : (["", ""] as [string, string]);
  const teamName = (id: string) => v.teams.find((x) => x.id === id)?.name ?? "";
  const colourOf = (id: string) => COLOURS[v.teams.find((x) => x.id === id)?.colour ?? 0];
  const textColourOf = (id: string) => TEXT_COLOURS[v.teams.find((x) => x.id === id)?.colour ?? 0];
  return (
    <section className="stack">
      <div className="scoreboard">
        {v.teams.map((tm) => (
          <div key={tm.id} className="score-chip" style={{ borderColor: COLOURS[tm.colour] }}>
            <span className="score-name" style={{ color: TEXT_COLOURS[tm.colour] }}>{tm.name}</span>
            <span className="score-value">{nd(tm.score, t)}</span>
          </div>
        ))}
      </div>
      {v.stage === "guess" && v.endsAt > 0 && <p className="timer small-timer" aria-live="off">{text}</p>}
      {v.hint && <p className="card big" style={{ margin: 0, textAlign: "center" }}>{fmt(t.scHintShown, { third: thirdName(t, v.hint) })}</p>}
      {v.done ? (
        <p className="phase-title">🏆 {v.winners.length === 1 ? teamName(v.winners[0]) : "—"}</p>
      ) : (
        <div className="sj-card stack">
          <div className="row-between muted">
            <span>{fmt(t.scRound, { i: v.round, n: v.rounds })}</span>
            <span>{fmt(t.scGiver, { name: v.giverName })}</span>
          </div>
          {v.spectrum && (
            <ScaleLine left={words[0]} right={words[1]} marks={v.reveal ? [
              { at: v.reveal.target, colour: "var(--color-paper)", label: t.scTarget },
              ...v.reveal.marks.map((m) => ({ at: m.position, colour: colourOf(m.teamId), label: teamName(m.teamId) })),
            ] : []} />
          )}
          {v.stage === "clue" && <p className="sj-question" style={{ fontSize: 32 }}>{t.scClueSay}</p>}
          {v.stage === "guess" && <p className="muted" style={{ margin: 0 }}>{fmt(t.scSubmitted, { n: v.submitted.length, total: v.teams.length })}</p>}
          {v.stage === "scored" && v.reveal && (
            <div className="stack">
              <p className="muted" style={{ margin: 0 }}>{t.scMarks}</p>
              {v.reveal.marks.map((m) => (
                <p key={m.teamId} className="big" style={{ margin: 0, color: textColourOf(m.teamId) }}>
                  {teamName(m.teamId)}: {fmt(t.scPoints, { pts: countOf(t.plural.point, m.points) })}
                </p>
              ))}
            </div>
          )}
        </div>
      )}
      <div className="row-gap">
        {!v.done && v.stage === "clue" && <button className="primary" onClick={() => act("clue")}>{t.scClueDone}</button>}
        {!v.done && v.stage === "guess" && <button className="primary" onClick={() => act("reveal")}>{t.scReveal}</button>}
        {!v.done && v.stage === "scored" && <button className="primary" onClick={() => act("next")}>{t.scNext}</button>}
        {v.done ? <button className="primary" onClick={() => send({ type: "endGame" })}>{t.backToLobby}</button>
          : <button className="ghost" onClick={() => act("end")}>{t.finish}</button>}
      </div>
    </section>
  );
}

export function ScalePhone({ view: v, t, lang, send }: { view: ScalePlayerView; t: Strings; lang: "ar" | "en"; send: Send }) {
  const me = v.teams.find((x) => x.id === v.me.teamId);
  const words = v.spectrum ? (lang === "en" ? v.spectrum.en : v.spectrum.ar) : (["", ""] as [string, string]);
  const [position, setPosition] = useState(50);
  if (v.done) return <p className="card big">🏆 {v.winners.length === 1 ? v.teams.find((x) => x.id === v.winners[0])?.name : "—"}</p>;

  const reveal = v.reveal;
  const myMark = reveal && me ? reveal.marks.find((m) => m.teamId === me.id) : undefined;
  const canGuess = v.stage === "guess" && !!me && !v.me.isGiver;
  return (
    <div className="stack">
      {me && <p className="big" style={{ margin: 0, color: TEXT_COLOURS[me.colour] }}>{me.name} · {nd(me.score, t)}</p>}
      {v.spectrum && <ScaleLine left={words[0]} right={words[1]} marks={[
        ...(v.me.target !== null ? [{ at: v.me.target, colour: "var(--color-paper)", label: t.scTarget }] : []),
        ...(reveal ? reveal.marks.map((m) => ({ at: m.position, colour: COLOURS[v.teams.find((x) => x.id === m.teamId)?.colour ?? 0], label: v.teams.find((x) => x.id === m.teamId)?.name ?? "" })) : []),
      ]} />}
      {v.me.isGiver && v.stage !== "scored" && <p className="card">{t.scYouGive}</p>}
      {v.hint && !v.me.isGiver && <p className="card big" style={{ margin: 0, textAlign: "center" }}>{fmt(t.scHintShown, { third: thirdName(t, v.hint) })}</p>}
      {v.me.isGiver && v.stage === "clue" && (
        <>
          <p className="sj-question" style={{ fontSize: 28 }}>{t.scClueSay}</p>
          <button className="primary" style={{ minHeight: 48 }} onClick={() => send({ type: "action", action: "clue" })}>{t.scClueDone}</button>
        </>
      )}
      {!v.me.isGiver && v.stage === "clue" && <p className="muted big">{t.scWaitClue}</p>}
      {canGuess && (
        <div className="stack">
          <div className="row-between muted"><span>{words[0]}</span><span>{words[1]}</span></div>
          <input type="range" min={0} max={100} value={position} aria-label={t.scPlace} style={{ width: "100%", height: 48 }}
            onChange={(e) => setPosition(Number(e.target.value))} />
          <button className="primary" style={{ minHeight: 48 }} onClick={() => send({ type: "action", action: "guess", payload: { position } })}>{t.scPlace}</button>
          {v.me.myGuess !== null && <p className="muted" style={{ margin: 0 }}>{fmt(t.scPlaced, { n: v.me.myGuess })}</p>}
        </div>
      )}
      {v.stage === "guess" && v.me.isGiver && <p className="muted big">{t.scWaitGuess}</p>}
      {v.stage === "scored" && (
        <p className="big" style={{ margin: 0 }}>
          {myMark ? fmt(t.scPoints, { pts: countOf(t.plural.point, myMark.points) }) : t.scNone}
        </p>
      )}
    </div>
  );
}
