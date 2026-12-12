import { useEffect, useRef, useState } from "react";
import type { CipherHostView, CipherPlayerView, Key, Team } from "@pingo/game-cipher";
import type { Lang, STRINGS } from "./lib/i18n";
import { PhaseBar, StateCard } from "./game-ui";
import { Stepper, num } from "./ui";
import { fmt, useCountdown } from "./ui";

// شفرة (Cipher), design: shifra. Spymasters see the key on their phone; operatives tap words; the TV shows the board.
// Each reader sees the words in their own language and direction (A11Y-031): Arabic words on an RTL grid, English words on an LTR grid.

type Strings = (typeof STRINGS)[keyof typeof STRINGS];
type Send = (msg: object) => void;
type View = CipherHostView | CipherPlayerView;

const teamName = (team: Team, t: Strings) => (team === 0 ? t.cpTeamRed : t.cpTeamGreen);
const keyClass = (k: Key | null) => (k === "t0" ? "red" : k === "t1" ? "green" : k === "n" ? "neutral" : k === "x" ? "assassin" : "");
const iso = (w: string) => `\u2068${w}\u2069`;

// A11Y-012: a card says its key in words, so colour is not the only cue.
// A shape for each key, so the card does not depend on colour alone (WCAG 1.4.1). Not translated: a symbol, not copy.
const keyTag = (k: Key | null) => (k === "t0" ? "\u25CF" : k === "t1" ? "\u25B2" : k === "n" ? "\u25CB" : k === "x" ? "\u2715" : "");
const keyName = (k: Key | null, t: Strings) => (k === "t0" ? t.cpRed : k === "t1" ? t.cpGreen : k === "n" ? t.cpNeutralName : k === "x" ? t.cpAssassinName : "");

function Board({ v, showKey, picked, onPick, big, t, lang }: { v: View; showKey: Key[] | null; picked?: number | null; onPick?: (i: number) => void; big?: boolean; t: Strings; lang: Lang }) {
  const list = lang === "en" ? v.wordsEn : v.words;
  return (
    <div className={`cp-grid ${big ? "big" : ""}`} dir={lang === "en" ? "ltr" : "rtl"}>
      {list.map((w, i) => {
        const shown = v.revealed[i];
        const hint = !shown && showKey ? showKey[i] : null;
        const cls = ["cp-word", shown ? `on ${keyClass(shown)}` : "", hint ? `key ${keyClass(hint)}` : "", picked === i ? "picked" : "",
          v.lastGuess?.cell === i ? "last" : ""].filter(Boolean).join(" ");
        return (
          <button key={i} className={cls} disabled={!onPick || !!shown} aria-pressed={picked === i} aria-label={shown || hint ? `${w} · ${keyName(shown ?? hint, t)}` : undefined} onClick={() => onPick?.(i)}>{(shown || hint) && <span className="cp-tag" aria-hidden="true">{keyTag(shown ?? hint)}</span>}{w}</button>
        );
      })}
    </div>
  );
}

function ClueLine({ v, t }: { v: View; t: Strings }) {
  if (!v.clue) return null;
  return (
    <div className="cp-clue">
      <span className="cp-clue-row"><bdi className="cp-clue-word">{v.clue.word}</bdi><span className="cp-n">{num(v.clue.n, t)}</span></span>
      <span className="muted small">{t.cpClue}</span>
    </div>
  );
}

const guessesText = (v: View, t: Strings) => fmt(t.cpGuessesLeft, { n: v.guessesLeft >= 25 ? t.cpNoLimit : v.guessesLeft });

function Result({ v, t }: { v: View; t: Strings }) {
  if (v.winner === null) return <h2 className="phone-title">{t.cpOver}</h2>;
  const loser: Team = v.winner === 0 ? 1 : 0;
  return (
    <>
      <h2 className="phone-title">{fmt(t.cpWins, { team: teamName(v.winner, t) })}</h2>
      <p className="muted" style={{ margin: 0, textAlign: "center" }}>
        {v.winReason === "assassin" ? fmt(t.cpWhyAssassin, { team: teamName(loser, t) }) : t.cpWhyWords}
      </p>
      <p className="cp-score">
        {t.cpRed} {v.teams[0].total - v.teams[0].left}/{num(v.teams[0].total, t)} · {t.cpGreen} {v.teams[1].total - v.teams[1].left}/{num(v.teams[1].total, t)}
      </p>
    </>
  );
}

export function CipherTable({ view: v, t, lang, send }: { view: CipherHostView; t: Strings; lang: Lang; send: Send }) {
  const { left, text } = useCountdown(v.endsAt);
  // With the timer on, the big screen reports once that the time ran out; the server checks the clock.
  const sentFor = useRef(0);
  useEffect(() => {
    if (!v.done && v.endsAt > 0 && left <= 0 && sentFor.current !== v.endsAt) {
      sentFor.current = v.endsAt;
      send({ type: "action", action: "timeout" });
    }
  });
  const spy = (team: Team) => v.teams[team].members.find((m) => m.id === v.teams[team].spymaster)?.name ?? "";
  return (
    <section className="stack mafia-tv">
      <div className="cp-head">
        <span className="chip chip-accent cp-team red">{t.cpRed} {num(v.teams[0].left, t)}</span>
        <span className="cp-head-clue">
          {v.done ? t.cpOver : v.clue
            ? <>{t.cpClue}: <bdi className="cp-clue-word">{v.clue.word}</bdi> <span className="cp-n">{num(v.clue.n, t)}</span></>
            : t.cpWaitClue}
        </span>
        <span className="chip chip-accent cp-team green">{t.cpGreen} {num(v.teams[1].left, t)}</span>
      </div>
      {v.done && <div className="cp-result"><Result v={v} t={t} /></div>}
      <Board v={v} showKey={v.done ? v.key : null} big  t={t} lang={lang} />
      {!v.done && (
        <p className="muted" style={{ margin: 0, textAlign: "center" }}>
          {fmt(t.cpTurnChip, { team: teamName(v.turn, t) })}
          {v.stage === "guess" ? ` · ${guessesText(v, t)}` : ""}
          {v.endsAt > 0 ? ` · ${text}` : ""}
        </p>
      )}
      <p className="muted small" style={{ margin: 0, textAlign: "center" }}>{fmt(t.cpSpymasters, { a: spy(0), b: spy(1) })}</p>
      <div className="row-gap">
        {v.done ? <button className="primary" onClick={() => send({ type: "endGame" })}>{t.backToLobby}</button>
          : <button className="ghost" onClick={() => send({ type: "action", action: "end" })}>{t.finish}</button>}
      </div>
    </section>
  );
}

export function CipherPhone({ view: v, t, lang, send }: { view: CipherPlayerView; t: Strings; lang: Lang; send: Send }) {
  const [word, setWord] = useState("");
  const [n, setN] = useState(1);
  const [picked, setPicked] = useState<number | null>(null);
  const [editing, setEditing] = useState(false);
  const act = (action: string, payload?: object) => send({ type: "action", action, payload });
  // a new clue or a revealed word: the old pick is gone
  const revealedKey = v.revealed.map((k) => k ?? "").join(",");
  useEffect(() => setPicked(null), [revealedKey, v.clue?.word]);
  useEffect(() => setEditing(false), [v.rejected]);

  const me = v.me;
  if (v.done) {
    return (
      <div className="stack">
        <PhaseBar chip={t.cpOver} t={t} />
        <Result v={v} t={t} />
        <Board v={v} showKey={v.key}  t={t} lang={lang} />
      </div>
    );
  }
  if (me.team === null) return <StateCard pose="wave" title={t.watching} />;
  const myTeam = teamName(me.team, t);

  if (me.spymaster) {
    const key = v.key ?? [];
    const count = (k: Key) => key.filter((x, i) => x === k && !v.revealed[i]).length;
    const chip = fmt(t.cpSpyChip, { team: myTeam });
    const summary = fmt(t.cpKeySummary, { r: count("t0"), g: count("t1"), n: count("n"), x: count("x") });
    if (me.canClue && v.rejected && !editing) {
      const msg = v.rejected === "on_board" ? t.cpErrOnBoard : v.rejected === "one_word" ? t.cpErrOneWord : t.cpErrEmpty;
      return (
        <div className="stack">
          <PhaseBar chip={chip} endsAt={v.endsAt || null} t={t} />
          <h2 className="phone-title">{t.cpRejected}</h2>
          <p className="time-up-box" style={{ textAlign: "center" }} role="alert">{msg}</p>
          <Board v={v} showKey={v.key}  t={t} lang={lang} />
          <button className="primary" onClick={() => { setWord(""); setEditing(true); }}>{t.cpNewClue}</button>
        </div>
      );
    }
    return (
      <div className="stack">
        <PhaseBar chip={chip} endsAt={v.endsAt || null} t={t} />
        <h2 className="phone-title">{me.canClue ? t.cpYourTurn : v.turn === me.team ? t.cpWaitTeam : fmt(t.cpTurnChip, { team: teamName(v.turn, t) })}</h2>
        {!me.canClue && <ClueLine v={v} t={t} />}
        <Board v={v} showKey={v.key}  t={t} lang={lang} />
        <p className="muted small" style={{ margin: 0, textAlign: "center" }}>{summary}</p>
        {me.canClue && (
          <form className="stack" onSubmit={(e) => { e.preventDefault(); if (word.trim()) { act("clue", { word: word.trim(), n }); setEditing(false); } }}>
            <input value={word} maxLength={30} placeholder={t.cpTypeClue} aria-label={t.cpTypeClue} onChange={(e) => setWord(e.target.value)} />
            <Stepper label={t.cpNumber} value={n} min={0} max={9} onChange={setN} />
            <p className="muted small" style={{ margin: 0 }}>{t.cpNumberHint}</p>
            <button className="primary" type="submit" disabled={!word.trim()}>{t.cpSendClue}</button>
          </form>
        )}
      </div>
    );
  }

  // Operative
  const chip = fmt(t.cpTurnChip, { team: teamName(v.turn, t) });
  if (me.canGuess) {
    return (
      <div className="stack">
        <PhaseBar chip={chip} endsAt={v.endsAt || null} t={t} />
        <h2 className="phone-title">{t.cpYourTurn}</h2>
        <ClueLine v={v} t={t} />
        <Board v={v} showKey={null} picked={picked} onPick={(i) => setPicked(picked === i ? null : i)} t={t} lang={lang} />
        <p className="muted small" style={{ margin: 0, textAlign: "center" }}>{guessesText(v, t)}</p>
        <button className="primary" disabled={picked === null} onClick={() => picked !== null && act("guess", { cell: picked })}>
          {picked === null ? t.cpTapWord : fmt(t.cpGuess, { word: iso(v.words[picked]) })}
        </button>
        <button className="ghost" onClick={() => act("endTurn")}>{t.cpEndTurn}</button>
      </div>
    );
  }
  return (
    <div className="stack">
      <PhaseBar chip={chip} endsAt={v.endsAt || null} t={t} />
      <h2 className="phone-title">{v.stage === "clue" ? t.cpWaitClue : v.turn === me.team ? t.cpYourTurn : fmt(t.cpTurnChip, { team: teamName(v.turn, t) })}</h2>
      <ClueLine v={v} t={t} />
      <Board v={v} showKey={null}  t={t} lang={lang} />
      <p className="muted small" style={{ margin: 0, textAlign: "center" }}>{fmt(t.cpYouAre, { team: myTeam })}</p>
    </div>
  );
}
