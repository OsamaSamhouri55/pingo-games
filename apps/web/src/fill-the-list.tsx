import { useRef, useState } from "react";
import type { FLHostView, FLPlayerView } from "@pingo/game-fill-the-list";
import type { Lang, STRINGS } from "./lib/i18n";
import { TEAM_COLOURS } from "./seen-jeem";
import { fmt, useCountdown, num } from "./ui";
import { PhaseBar } from "./game-ui";
import { teamText } from "./lib/team-colour";
import { teamInk } from "./lib/avatar-style";

// Fill the List (عبّي القائمة): the TV shows hidden answer slots; teams type answers on their phones.

type Strings = (typeof STRINGS)[Lang];
type Send = (msg: object) => void;
type View = FLHostView | FLPlayerView;

function names(v: View, t: Strings) {
  const players = new Map(v.players.map((p) => [p.id, p.name]));
  const player = (id: string) => players.get(id) ?? "?";
  const team = (id: string | null) => {
    const tm = v.teams.find((x) => x.id === id);
    if (!tm) return "";
    return v.solo ? player(tm.members[0]) : fmt(t.teamN, { n: v.teams.indexOf(tm) + 1 });
  };
  const colour = (id: string | null) => TEAM_COLOURS[(v.teams.find((x) => x.id === id)?.colour ?? 0) % TEAM_COLOURS.length];
  return { player, team, colour };
}

function Timer({ endsAt, t, big }: { endsAt: number; t: Strings; big?: boolean }) {
  const { left, text } = useCountdown(endsAt);
  return <span className={big ? "timer fl-timer" : "sj-timer"}>{left > 0 ? text : t.timeUp}</span>;
}

function Teams({ v, t }: { v: View; t: Strings }) {
  const { team, colour, player } = names(v, t);
  return (
    <div className="scoreboard">
      {v.teams.map((tm) => (
        <div key={tm.id} className={`score-chip ${v.turn === tm.id ? "active" : ""} ${tm.out ? "fl-out" : ""}`} style={{ borderColor: colour(tm.id) }}>
          <span className="score-name" style={{ color: teamText(colour(tm.id)) }}>{team(tm.id)}{tm.out ? ` · ${t.outLabel}` : ""}</span>
          <span className="score-value">{num(tm.score, t)}</span>
          {v.mode === "turns" && <span>{"❌".repeat(tm.strikes)}</span>}
          {!v.solo && <span className="muted small">{tm.members.map(player).join("، ")}</span>}
        </div>
      ))}
    </div>
  );
}

const RESULT = (t: Strings, r: "hit" | "miss" | "repeat") => (r === "hit" ? t.flHit : r === "repeat" ? t.flRepeat : t.flMiss);

// ---------------------------------------------------------------- TV

export function FillListTable({ view: v, t, lang, send }: { view: FLHostView; t: Strings; lang: Lang; send: Send }) {
  const { team, colour, player } = names(v, t);
  const act = (action: string, payload?: object) => send({ type: "action", action, payload });
  const found = v.slots.filter((x) => x?.teamId).length;
  return (
    <section className="stack">
      <div className="stack">
        <PhaseBar chip={v.title[lang]} endsAt={v.stage === "playing" ? v.endsAt : null} t={t} />
        <h2 className="tv-headline" style={{ margin: 0 }}>{v.title[lang]}</h2>
        <div className="row-between muted">
          <span>{fmt(t.listOf, { i: v.index + 1, n: v.total })}</span>
          <span>{fmt(t.foundCount, { found, total: v.slots.length })}</span>
        </div>
        {v.stage === "playing" && v.mode === "turns" && v.turn && (
          <p className="big" style={{ color: teamText(colour(v.turn)), margin: 0 }}>{fmt(t.turnOf, { team: team(v.turn) })} · <Timer endsAt={v.endsAt} t={t} /></p>
        )}
        {v.bonusTo && <p className="hint big">{fmt(t.flBonus, { team: team(v.bonusTo), n: 3 })}</p>}
      </div>
      <div className="fl-grid">
        {v.slots.map((slot, i) => (
          <div key={i} className={`fl-slot ${slot ? (slot.teamId ? "found" : "missed") : ""}`}
            style={slot?.teamId ? { background: colour(slot.teamId), color: teamInk(colour(slot.teamId)) } : undefined}>
            {slot ? slot.text[lang] : i + 1}
          </div>
        ))}
      </div>
      <Teams v={v} t={t} />
      {v.log.length > 0 && v.stage !== "done" && (
        <div className="card fl-log">
          {[...v.log].reverse().map((g) => (
            <div key={g.i} className="row-between">
              <span style={{ color: teamText(colour(g.teamId)) }}>{player(g.playerId)}: «{g.text}» {RESULT(t, g.result)}{g.overridden ? " ✎" : ""}</span>
              {!g.overridden && (g.result === "hit"
                ? <button className="ghost small-btn" onClick={() => act("reject", { i: g.i })}>{t.flReject}</button>
                : <button className="ghost small-btn" onClick={() => act("accept", { i: g.i })}>{t.flAccept}</button>)}
            </div>
          ))}
        </div>
      )}
      <div className="row-gap">
        {v.stage === "playing" && v.mode === "turns" && <button className="ghost" onClick={() => act("timeout")}>{t.flTimeout}</button>}
        {v.stage === "playing" && <button className="ghost" onClick={() => act("end")}>{t.flEndList}</button>}
        {v.stage === "reveal" && <button className="primary" onClick={() => act("next")}>{v.index + 1 < v.total ? t.flNextList : t.finish}</button>}
        {v.stage === "done"
          ? <button className="primary" onClick={() => send({ type: "endGame" })}>{t.backToLobby}</button>
          : <button className="ghost" onClick={() => act("finish")}>{t.finish}</button>}
      </div>
      {v.stage === "done" && <p className="phase-title">🏆 {v.winners.map(team).join(" · ")}</p>}
    </section>
  );
}

// ---------------------------------------------------------------- phone

export function FillListPhone({ view: v, t, lang, send }: { view: FLPlayerView; t: Strings; lang: Lang; send: Send }) {
  const { team, colour } = names(v, t);
  const [text, setText] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const found = v.slots.filter((x) => x?.teamId).length;
  const submit = () => {
    if (!text.trim()) return;
    send({ type: "action", action: "guess", payload: { text } });
    setText("");
    input.current?.focus();
  };
  const me = v.teams.find((x) => x.id === v.me.teamId);
  const { left } = useCountdown(v.endsAt);
  const timeUp = v.mode === "race" && left <= 0;
  return (
    <div className="stack">
      <PhaseBar chip={v.title[lang]} endsAt={v.stage === "playing" ? v.endsAt : null} t={t} />
      <p className="big" style={{ margin: 0, color: teamText(colour(v.me.teamId)) }}>{team(v.me.teamId)} · {me?.score ?? 0}</p>
      <div className="stack">
        <h2 className="phone-title">{v.title[lang]}</h2>
        <p className="muted" style={{ margin: 0, textAlign: "center" }}>{fmt(t.foundCount, { found, total: v.slots.length })} · {t.flOneAtATime}</p>
        {v.stage === "playing" && timeUp ? (
          <p className="time-up-box" role="alert">{t.flTimeUpPhone}</p>
        ) : v.canGuess ? (
          <>
            {v.mode === "turns" && <p className="hint" style={{ margin: 0 }}>{t.flYourTurn}</p>}
            <input ref={input} value={text} maxLength={60} autoComplete="off" autoCorrect="off" spellCheck={false}
              placeholder={t.flTypeHere} aria-label={t.flTypeHere} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} />
            <button className="primary" disabled={!text.trim()} onClick={submit}>{t.send}</button>
          </>
        ) : v.stage === "playing" && v.turn ? (
          <p className="big" style={{ color: teamText(colour(v.turn)), margin: 0 }}>{fmt(t.turnOf, { team: team(v.turn) })}</p>
        ) : v.stage === "done" ? (
          <p className="phase-title small-title">🏆 {v.winners.map(team).join(" · ")}</p>
        ) : (
          <p className="muted" style={{ margin: 0 }}>{t.flWatch}</p>
        )}
        {v.lastGuess && v.stage === "playing" && <p className="big" style={{ margin: 0 }}>«{v.lastGuess.text}» {RESULT(t, v.lastGuess.result)}</p>}
      </div>
      <Teams v={v} t={t} />
    </div>
  );
}
