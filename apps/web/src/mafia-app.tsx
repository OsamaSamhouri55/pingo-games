import { useEffect, useState } from "react";
import type { AppHostView, AppPlayerView, AppPublicPlayer, MafiaRole, Prompt } from "@pingo/game-mafia";
import type { Lang, STRINGS } from "./lib/i18n";
import { fmt, Reveal, useCountdown } from "./ui";

// Mafia with the app as the narrator: TV (table) and phone screens.

type Strings = (typeof STRINGS)[Lang];
type Send = (msg: object) => void;
const MAFIA_TEAM = new Set<MafiaRole>(["mafia", "secretMafia", "mafiaJack"]);

const namer = (players: AppPublicPlayer[]) => {
  const map = new Map(players.map((p) => [p.id, p.name]));
  return (id: string | null | undefined) => (id ? map.get(id) ?? "?" : "");
};
const joiner = (lang: Lang) => (lang === "ar" ? "، " : ", ");

function Timer({ endsAt, t, small }: { endsAt: number; t: Strings; small?: boolean }) {
  const { left, text } = useCountdown(endsAt);
  return <p className={`timer ${small ? "small-timer" : ""}`}>{left > 0 ? text : t.timeUp}</p>;
}

function PlayersPanel({ players, t }: { players: AppPublicPlayer[]; t: Strings }) {
  return (
    <div className="card">
      {players.map((p) => (
        <div key={p.id} className={`player ${p.alive ? "" : "offline"}`}>
          <span className="name">{p.alive ? "" : "☠️ "}{p.name}{p.silenced ? " 🤐" : ""}</span>
          {p.role && <span className={`tag ${MAFIA_TEAM.has(p.role) ? "tag-mafia" : ""}`}>{t.mafiaRoles[p.role]}</span>}
          {!p.role && p.team && <span className={`tag ${p.team === "mafia" ? "tag-mafia" : ""}`}>{p.team === "mafia" ? t.mafia : t.citizensAuto}</span>}
        </div>
      ))}
    </div>
  );
}

function ResultSummary({ v, t, lang }: { v: Pick<AppHostView, "result" | "players">; t: Strings; lang: Lang }) {
  const r = v.result;
  if (!r) return null;
  const name = namer(v.players);
  const reason = { no_nominees: t.reasonNoNominees, tie: t.reasonTie, no_majority: t.reasonNoMajority, no_votes: t.reasonNoVotes, eliminated: "" }[r.reason];
  return (
    <div className="stack">
      {r.eliminated ? <p className="big"><strong>{name(r.eliminated)}</strong> {t.votedOut}</p> : <p className="big">{reason}</p>}
      {r.tally.map((x) => (
        <p key={x.id} className="tally"><strong>{name(x.id)}</strong> ({x.voters.length}): {x.voters.map(name).join(joiner(lang))}</p>
      ))}
      {r.skipped.length > 0 && <p className="tally muted">{t.abstained}: {r.skipped.map(name).join(joiner(lang))}</p>}
      {r.revenge.length > 0 && <p className="tally">{t.tookWith}: <strong>{r.revenge.map(name).join(joiner(lang))}</strong></p>}
    </div>
  );
}

// ---------------------------------------------------------------- TV

export function MafiaAppTable({ view: v, t, lang, send }: { view: AppHostView; t: Strings; lang: Lang; send: Send }) {
  const name = namer(v.players);
  const advance = () => send({ type: "action", action: "advance" });

  let body: React.ReactNode = null;
  switch (v.phase) {
    case "night":
      body = (
        <>
          <p className="phase-title">🌙 {t.night}</p>
          <p className="muted">{t.nightReady}</p>
          {v.ready && <p className="big">{fmt(t.readyCount, v.ready)}</p>}
          <button className="ghost" onClick={advance}>{t.skipWaiting}</button>
        </>
      );
      break;
    case "revenge":
      body = (
        <>
          <p className="phase-title small-title">{name(v.revengeBy)} {t.revengeTitle}</p>
          <ResultSummary v={v} t={t} lang={lang} />
          <button className="ghost" onClick={advance}>{t.skip}</button>
        </>
      );
      break;
    case "day": {
      const silenced = v.players.filter((p) => p.silenced);
      body = (
        <>
          <p className="phase-title">☀️ {t.day}</p>
          <p className="big">{v.nightDeaths.length ? `${t.diedTonight}: ${v.nightDeaths.map(name).join(joiner(lang))}` : t.nobodyDied}</p>
          {silenced.map((p) => <p key={p.id} className="hint">🤐 {p.name}: {t.silencedToday}</p>)}
          <Timer endsAt={v.dayEndsAt} t={t} />
          <div className="row-gap">
            <button className="ghost" onClick={() => send({ type: "action", action: "extend" })}>{t.addMinute}</button>
            <button className="primary" onClick={advance}>{t.startNominations}</button>
          </div>
        </>
      );
      break;
    }
    case "nominate":
      body = (
        <>
          <p className="phase-title small-title">{t.nominateTitle}</p>
          <p className="muted">{t.nominateHint}</p>
          {v.nominations.map((n) => (
            <p key={n.id} className="tally">
              <strong>{name(n.id)}</strong> ← {n.by.map(name).join(joiner(lang))}
              {v.needSecond && n.by.length < 2 ? <span className="muted"> ({t.needsSecond})</span> : null}
            </p>
          ))}
          <button className="primary" onClick={advance}>{t.startDefence}</button>
        </>
      );
      break;
    case "defence":
      body = v.defence && (
        <>
          <p className="muted">{t.defenceTitle} ({v.defence.index + 1}/{v.defence.total})</p>
          <p className="phase-title">{name(v.defence.id)}</p>
          <Timer endsAt={v.defence.endsAt} t={t} />
          <button className="primary" onClick={advance}>{v.defence.index + 1 < v.defence.total ? t.next : t.startVote}</button>
        </>
      );
      break;
    case "vote":
      body = v.vote && (
        <>
          <p className="phase-title small-title">{v.vote.revote ? t.revoteTitle : t.voteTitle}</p>
          <p className="big">{v.vote.candidates.map(name).join(joiner(lang))}</p>
          {v.ready && <p className="muted">{fmt(t.votedCount, v.ready)}</p>}
          {v.vote.revote && <ResultSummary v={v} t={t} lang={lang} />}
          <button className="ghost" onClick={advance}>{t.revealVotes}</button>
        </>
      );
      break;
    case "result":
      body = (
        <>
          <p className="phase-title small-title">{t.resultTitle}</p>
          <ResultSummary v={v} t={t} lang={lang} />
          <button className="primary" onClick={advance}>{t.toNight}</button>
        </>
      );
      break;
    case "ended":
      body = <p className="phase-title">{v.winner === "mafia" ? t.mafiaWin : v.winner === "citizens" ? t.citizensWin : t.endGame}</p>;
      break;
  }

  return (
    <section className="stack">
      <div className={`phase ${v.phase === "night" ? "night" : "day"} stack`}>
        <p className="muted">{t.round} {v.round}</p>
        {body}
      </div>
      <PlayersPanel players={v.players} t={t} />
      <div className="row-gap">
        {v.phase === "ended"
          ? <button className="primary" onClick={() => send({ type: "endGame" })}>{t.backToLobby}</button>
          : <button className="ghost" onClick={() => send({ type: "action", action: "end" })}>{t.endEarly}</button>}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- phone

const PROMPT_TITLE: Record<Prompt["kind"], keyof Strings> = {
  kill: "promptKill", silence: "promptSilence", protect: "promptProtect", check: "promptCheck", shoot: "promptShoot",
};

function PickList({ options, selected, name, onPick }: { options: string[]; selected: string | null; name: (id: string) => string; onPick: (id: string) => void }) {
  return (
    <div className="chips">
      {options.map((id) => (
        <button key={id} className={selected === id ? "primary" : "ghost"} aria-pressed={selected === id} onClick={() => onPick(id)}>{name(id)}</button>
      ))}
    </div>
  );
}

export function MafiaAppPhone({ view: v, t, lang, send }: { view: AppPlayerView; t: Strings; lang: Lang; send: Send }) {
  const name = namer(v.players);
  const me = v.me;
  const [pick, setPick] = useState<string | null>(null);
  useEffect(() => setPick(null), [v.phase, v.round, v.vote?.revote]);

  const night = v.night;
  let body: React.ReactNode = null;

  if (v.revenge) {
    body = (
      <div className="card stack">
        <p className="big">{t.revengePrompt}</p>
        <PickList options={v.revenge.options} selected={pick} name={name} onPick={setPick} />
        <button className="primary" disabled={!pick} onClick={() => send({ type: "action", action: "revenge", payload: { target: pick } })}>{t.confirm}</button>
      </div>
    );
  } else if (v.phase === "night" && night) {
    const choice = night.choice;
    if (choice?.confirmed) {
      body = <p className="card big">{t.waitingCity}</p>;
    } else if (night.prompts.length === 0) {
      // Citizens: their role and one Ready button.
      body = (
        <div className="card stack">
          <p className="big" style={{ margin: 0 }}>{t.mafiaRoles[me.role]}</p>
          <p className="muted" style={{ margin: 0 }}>{t.readyHint}</p>
          <button className="primary" onClick={() => send({ type: "action", action: "night", payload: { confirm: true } })}>{t.ready}</button>
        </div>
      );
    } else {
      const missing = night.prompts.some((p) => !p.optional && !choice?.[p.field]);
      body = (
        <div className="card stack">
          {night.prompts.map((p) => (
            <div key={p.field} className="stack">
              <p className="big" style={{ margin: 0 }}>{t[PROMPT_TITLE[p.kind]] as string}</p>
              <PickList options={p.options} selected={choice?.[p.field] ?? null} name={name}
                onPick={(id) => send({ type: "action", action: "night", payload: { [p.field]: id } })} />
              {p.optional && (
                <button className={choice?.[p.field] ? "ghost" : "primary"} onClick={() => send({ type: "action", action: "night", payload: { [p.field]: null } })}>{t.noShot}</button>
              )}
            </div>
          ))}
          {v.teammates.length > 0 && (
            <div className="team">
              <strong>{t.yourTeam}</strong>
              {v.teammates.map((m) => {
                const tp = night.teamPicks.find((x) => x.id === m.id);
                return (
                  <p key={m.id} style={{ margin: "4px 0" }}>
                    {name(m.id)} ({t.mafiaRoles[m.role]}){tp ? ` → ${tp.target ? name(tp.target) : t.notYet}${tp.confirmed ? " ✓" : ""}` : " ☠️"}
                  </p>
                );
              })}
            </div>
          )}
          <button className="primary" disabled={missing} onClick={() => send({ type: "action", action: "night", payload: { confirm: true } })}>{t.confirm}</button>
        </div>
      );
    }
  } else if (v.phase === "day") {
    body = (
      <div className="card stack">
        <p className="big">{v.nightDeaths.length ? `${t.diedTonight}: ${v.nightDeaths.map(name).join(joiner(lang))}` : t.nobodyDied}</p>
        {me.silenced && <p className="hint big">{t.youSilenced}</p>}
        <Timer endsAt={v.dayEndsAt} t={t} small />
      </div>
    );
  } else if (v.phase === "nominate") {
    const others = v.players.filter((p) => p.alive && p.id !== me.id).map((p) => p.id);
    body = (
      <div className="card stack">
        {me.alive && me.canVote ? (
          <>
            <p className="big" style={{ margin: 0 }}>{t.nominatePrompt}</p>
            <PickList options={others} selected={v.myNomination} name={name} onPick={(id) => send({ type: "action", action: "nominate", payload: { target: id } })} />
            {v.myNomination && <button className="ghost" onClick={() => send({ type: "action", action: "nominate", payload: { target: null } })}>{t.withdraw}</button>}
          </>
        ) : me.alive ? <p className="hint">{t.cantVote}</p> : null}
        {v.nominations.map((n) => <p key={n.id} className="tally"><strong>{name(n.id)}</strong> ← {n.by.map(name).join(joiner(lang))}</p>)}
      </div>
    );
  } else if (v.phase === "defence" && v.defence) {
    body = <div className="card"><p className="muted">{t.defenceNow}</p><p className="big"><strong>{name(v.defence.id)}</strong></p></div>;
  } else if (v.phase === "vote" && v.vote) {
    body = (
      <div className="card stack">
        {!me.alive ? null : !me.canVote ? <p className="hint">{t.cantVote}</p> : v.myVote ? <p className="big">{t.voteSent}</p> : (
          <>
            <p className="big" style={{ margin: 0 }}>{v.vote.revote ? t.revoteTitle : t.votePrompt}</p>
            <PickList options={[...v.vote.candidates, "skip"]} selected={pick} name={(id) => (id === "skip" ? t.abstain : name(id))} onPick={setPick} />
            <button className="primary" disabled={!pick} onClick={() => send({ type: "action", action: "vote", payload: { target: pick } })}>{t.confirm}</button>
          </>
        )}
      </div>
    );
  } else if (v.phase === "result") {
    body = <div className="card"><ResultSummary v={v} t={t} lang={lang} /></div>;
  } else if (v.phase === "ended") {
    body = <p className="card big">{v.winner === "mafia" ? t.mafiaWin : v.winner === "citizens" ? t.citizensWin : t.endGame}</p>;
  }

  const seeRoles = v.players.some((p) => p.role);
  return (
    <div className="stack">
      <div className={`phase ${v.phase === "night" ? "night" : "day"}`}>
        <p className="phase-title small-title">{v.phase === "night" ? `🌙 ${t.night}` : `☀️ ${t.day}`}</p>
        <p className="muted">{t.round} {v.round}</p>
      </div>
      <Reveal hiddenLabel={t.tapToReveal} hideLabel={t.tapToHide}>
        <span className="muted">{t.yourRole}</span>
        <span className={`role ${MAFIA_TEAM.has(me.role) ? "role-mafia" : ""}`}>{t.mafiaRoles[me.role]}</span>
        <span className="muted">{t.mafiaRoleHints[me.role]}</span>
        {v.teammates.length > 0 && <span className="team">{t.yourTeam}: {v.teammates.map((m) => `${name(m.id)} (${t.mafiaRoles[m.role]})`).join(joiner(lang))}</span>}
        {v.checks.length > 0 && (
          <span className="team">{t.checkResults}: {v.checks.map((c) => `${name(c.targetId)}: ${c.mafia ? t.isMafia : t.notMafia}`).join(joiner(lang))}</span>
        )}
        {v.bulletUsed !== null && <span className="team">{v.bulletUsed ? t.bulletGone : t.bulletLeft}</span>}
      </Reveal>
      {!me.alive && v.phase !== "ended" && !v.revenge && <p className="card">☠️ {t.youAreDead}</p>}
      {body}
      {seeRoles && (
        <div>
          <p className="muted">{t.allRoles}</p>
          <PlayersPanel players={v.players} t={t} />
        </div>
      )}
    </div>
  );
}
