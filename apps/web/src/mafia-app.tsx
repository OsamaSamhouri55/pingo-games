import { useEffect, useState, type ReactNode } from "react";
import type { AppHostView, AppPlayerView, AppPublicPlayer, MafiaRole, Prompt } from "@pingo/game-mafia";
import type { Lang, STRINGS } from "./lib/i18n";
import { fmt, Reveal, useCountdown } from "./ui";

// Mafia with the app as the narrator: TV (table) and phone screens (design: mafia-final-v2).
// Layout: a phase chip and timer at the top, a title and hint, player rows to choose from, and the action at the bottom.

type Strings = (typeof STRINGS)[Lang];
type Send = (msg: object) => void;
const MAFIA_TEAM = new Set<MafiaRole>(["mafia", "secretMafia", "mafiaJack"]);

const namer = (players: AppPublicPlayer[]) => {
  const map = new Map(players.map((p) => [p.id, p.name]));
  return (id: string | null | undefined) => (id ? map.get(id) ?? "?" : "");
};
const joiner = (lang: Lang) => (lang === "ar" ? "، " : ", ");

// ---------------------------------------------------------------- shared pieces

function TimerChip({ endsAt, t }: { endsAt: number; t: Strings }) {
  const { left, text } = useCountdown(endsAt);
  return <span className="tv-chip">{left > 0 ? text : t.timeUp}</span>;
}

// The phase chip, and the timer when the phase has a deadline.
function PhaseBar({ chip, endsAt, t }: { chip: string; endsAt?: number | null; t: Strings }) {
  return (
    <div className="row-between">
      <span className="chip">{chip}</span>
      {endsAt ? <TimerChip endsAt={endsAt} t={t} /> : null}
    </div>
  );
}

// A round avatar with the player's first letter, coloured by their place in the room.
function Avatar({ name, index }: { name: string; index: number }) {
  return <span className="avatar" style={{ background: `var(--color-team-${(index % 10) + 1})` }} aria-hidden="true">{[...name][0]}</span>;
}

// Players to choose from: full-width rows; the chosen one is outlined in red.
function PlayerRows({ ids, selected, name, indexOf, onPick }: {
  ids: string[]; selected: string | null; name: (id: string) => string; indexOf: (id: string) => number; onPick: (id: string) => void;
}) {
  return (
    <div className="pick-rows">
      {ids.map((id) => (
        <button key={id} className={`pick-row ${selected === id ? "picked" : ""}`} aria-pressed={selected === id} onClick={() => onPick(id)}>
          <Avatar name={name(id)} index={indexOf(id)} />
          <span className="name">{name(id)}</span>
        </button>
      ))}
    </div>
  );
}

// A full screen with Pingo, a title and a hint (sleep, eliminated, no one eliminated).
function StateCard({ img, title, hint, children }: { img: string; title: string; hint?: string; children?: ReactNode }) {
  return (
    <div className="state-screen">
      <img src={img} alt="" width={120} height={150} />
      <h2>{title}</h2>
      {hint && <p className="muted">{hint}</p>}
      {children}
    </div>
  );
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

// Everyone in the game as tiles; eliminated players are greyed; roles show once revealed.
function TvTiles({ players, t }: { players: AppPublicPlayer[]; t: Strings }) {
  return (
    <div className="mafia-tiles">
      {players.map((p, i) => (
        <div key={p.id} className={`mafia-tile ${p.alive ? "" : "dead"}`}>
          <Avatar name={p.name} index={i} />
          <span className="name">{p.name}{p.silenced ? " 🤐" : ""}</span>
          {p.role && <span className={`tag ${MAFIA_TEAM.has(p.role) ? "tag-mafia" : ""}`}>{t.mafiaRoles[p.role]}</span>}
        </div>
      ))}
    </div>
  );
}

export function MafiaAppTable({ view: v, t, lang, send }: { view: AppHostView; t: Strings; lang: Lang; send: Send }) {
  const name = namer(v.players);
  const advance = () => send({ type: "action", action: "advance" });
  const alive = v.players.filter((p) => p.alive).length;

  let chip = "";
  let endsAt: number | null = null;
  let body: ReactNode = null;
  switch (v.phase) {
    case "night":
      chip = fmt(t.mafiaChipNight, { n: v.round });
      body = (
        <>
          <h2 className="tv-headline">🌙 {t.night}</h2>
          <p className="muted">{t.nightReady}</p>
          {v.ready && <p className="big">{fmt(t.readyCount, v.ready)}</p>}
          <button className="ghost" onClick={advance}>{t.skipWaiting}</button>
        </>
      );
      break;
    case "revenge":
      chip = t.mafiaChipRevenge;
      body = (
        <>
          <h2 className="tv-headline">{name(v.revengeBy)} {t.revengeTitle}</h2>
          <ResultSummary v={v} t={t} lang={lang} />
          <button className="ghost" onClick={advance}>{t.skip}</button>
        </>
      );
      break;
    case "day": {
      chip = fmt(t.mafiaChipDay, { n: v.round });
      endsAt = v.dayEndsAt;
      const silenced = v.players.filter((p) => p.silenced);
      body = (
        <>
          <h2 className="tv-headline">{v.nightDeaths.length ? `${t.diedTonight}: ${v.nightDeaths.map(name).join(joiner(lang))}` : t.nobodyDied}</h2>
          {silenced.map((p) => <p key={p.id} className="hint">🤐 {p.name}: {t.silencedToday}</p>)}
          <div className="row-gap">
            <button className="ghost" onClick={() => send({ type: "action", action: "extend" })}>{t.addMinute}</button>
            <button className="primary" onClick={advance}>{t.startNominations}</button>
          </div>
        </>
      );
      break;
    }
    case "nominate":
      chip = fmt(t.mafiaChipNominate, { n: v.round });
      body = (
        <>
          <h2 className="tv-headline">{v.nominations.length ? fmt(t.mafiaNominated, { names: v.nominations.map((n) => name(n.id)).join(" · ") }) : t.nominateTitle}</h2>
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
      chip = t.mafiaChipDefence;
      endsAt = v.defence?.endsAt ?? null;
      body = v.defence && (
        <>
          <h2 className="tv-headline">{fmt(t.mafiaDefends, { name: name(v.defence.id) })}</h2>
          <p className="muted">{t.defenceTitle} ({v.defence.index + 1}/{v.defence.total}) · {t.mafiaVoteAfter}</p>
          <button className="primary" onClick={advance}>{v.defence.index + 1 < v.defence.total ? t.next : t.startVote}</button>
        </>
      );
      break;
    case "vote":
      chip = t.mafiaChipVote;
      body = v.vote && (
        <>
          <h2 className="tv-headline">{fmt(t.mafiaMajority, { need: Math.floor(alive / 2) + 1, n: alive })}</h2>
          <p className="big">{v.vote.revote ? t.revoteTitle : t.voteTitle}: {v.vote.candidates.map(name).join(joiner(lang))}</p>
          {v.ready && <p className="muted">{fmt(t.votedCount, v.ready)}</p>}
          {v.vote.revote && <ResultSummary v={v} t={t} lang={lang} />}
          <button className="ghost" onClick={advance}>{t.revealVotes}</button>
        </>
      );
      break;
    case "result":
      chip = v.result?.eliminated ? t.mafiaChipEliminated : t.mafiaChipTie;
      body = (
        <>
          <ResultSummary v={v} t={t} lang={lang} />
          <button className="primary" onClick={advance}>{t.toNight}</button>
        </>
      );
      break;
    case "ended":
      chip = t.mafiaChipOver;
      body = (
        <div className="mafia-over">
          <img src={v.winner === "mafia" ? "/pingo/expr-sad.svg" : "/pingo/pose-wave.svg"} alt="" width={130} height={163} />
          <h2 className="tv-headline">{v.winner === "mafia" ? t.mafiaWin : v.winner === "citizens" ? t.citizensWin : t.endGame}</h2>
        </div>
      );
      break;
  }

  return (
    <section className="stack mafia-tv">
      <PhaseBar chip={chip} endsAt={endsAt} t={t} />
      <TvTiles players={v.players} t={t} />
      <div className="stack">{body}</div>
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

export function MafiaAppPhone({ view: v, t, lang, send }: { view: AppPlayerView; t: Strings; lang: Lang; send: Send }) {
  const name = namer(v.players);
  const indexOf = (id: string) => Math.max(0, v.players.findIndex((p) => p.id === id));
  const me = v.me;
  const [pick, setPick] = useState<string | null>(null);
  useEffect(() => setPick(null), [v.phase, v.round, v.vote?.revote]);

  const night = v.night;
  let chip: string = v.phase === "night" ? t.night : t.day;
  let endsAt: number | null = null;
  let body: ReactNode = null;

  if (v.revenge) {
    chip = t.mafiaChipRevenge;
    body = (
      <>
        <h2 className="phone-title">{t.revengePrompt}</h2>
        <PlayerRows ids={v.revenge.options} selected={pick} name={name} indexOf={indexOf} onPick={setPick} />
        <div className="phone-actions">
          <button className="primary" disabled={!pick} onClick={() => send({ type: "action", action: "revenge", payload: { target: pick } })}>{t.confirm}</button>
        </div>
      </>
    );
  } else if (!me.alive && v.phase !== "ended") {
    body = <StateCard img="/pingo/expr-sad.svg" title={t.mafiaOutTitle} hint={t.mafiaOutHint} />;
  } else if (v.phase === "night" && night) {
    const choice = night.choice;
    if (choice?.confirmed) {
      body = <StateCard img="/pingo/pose-sleep.svg" title={t.mafiaSleep} hint={t.waitingCity} />;
    } else if (night.prompts.length === 0) {
      // Citizens sleep; their Ready lets the night end as soon as everyone is ready.
      body = (
        <StateCard img="/pingo/pose-sleep.svg" title={t.mafiaSleep} hint={t.mafiaSleepHint}>
          <button className="ghost" onClick={() => send({ type: "action", action: "night", payload: { confirm: true } })}>{t.ready}</button>
        </StateCard>
      );
    } else {
      const missing = night.prompts.some((p) => !p.optional && !choice?.[p.field]);
      body = (
        <>
          {night.prompts.map((p) => (
            <div key={p.field} className="stack">
              <h2 className="phone-title">{t[PROMPT_TITLE[p.kind]] as string}</h2>
              <PlayerRows ids={p.options} selected={choice?.[p.field] ?? null} name={name} indexOf={indexOf}
                onPick={(id) => send({ type: "action", action: "night", payload: { [p.field]: id } })} />
              {p.optional && (
                <button className="ghost" aria-pressed={!choice?.[p.field]} onClick={() => send({ type: "action", action: "night", payload: { [p.field]: null } })}>{t.noShot}</button>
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
          <div className="phone-actions">
            <button className="primary" disabled={missing} onClick={() => send({ type: "action", action: "night", payload: { confirm: true } })}>{t.confirm}</button>
          </div>
        </>
      );
    }
  } else if (v.phase === "day") {
    endsAt = v.dayEndsAt;
    body = (
      <>
        <h2 className="phone-title">{v.nightDeaths.length ? `${t.diedTonight}: ${v.nightDeaths.map(name).join(joiner(lang))}` : t.nobodyDied}</h2>
        {me.silenced && <p className="hint big">{t.youSilenced}</p>}
      </>
    );
  } else if (v.phase === "nominate") {
    chip = t.mafiaChipNominateShort;
    const others = v.players.filter((p) => p.alive && p.id !== me.id).map((p) => p.id);
    body = me.canVote ? (
      <>
        <h2 className="phone-title">{t.nominatePrompt}</h2>
        {v.nominations.length > 0 && <p className="muted">{fmt(t.mafiaNominated, { names: v.nominations.map((n) => name(n.id)).join(" · ") })}</p>}
        <PlayerRows ids={others} selected={v.myNomination} name={name} indexOf={indexOf}
          onPick={(id) => send({ type: "action", action: "nominate", payload: { target: id } })} />
        {v.myNomination && (
          <div className="phone-actions">
            <button className="ghost" onClick={() => send({ type: "action", action: "nominate", payload: { target: null } })}>{t.withdraw}</button>
          </div>
        )}
      </>
    ) : <p className="hint">{t.cantVote}</p>;
  } else if (v.phase === "defence" && v.defence) {
    chip = t.mafiaChipDefence;
    endsAt = v.defence.endsAt;
    body = (
      <div className="defence-card">
        <h2>{fmt(t.mafiaDefends, { name: name(v.defence.id) })}</h2>
        <p>{t.mafiaDefenceHint}</p>
      </div>
    );
  } else if (v.phase === "vote" && v.vote) {
    chip = t.mafiaChipVote;
    const alive = v.players.filter((p) => p.alive).length;
    body = !me.canVote ? <p className="hint">{t.cantVote}</p> : v.myVote ? <StateCard img="/pingo/pose-sleep.svg" title={t.voteSent} /> : (
      <>
        <h2 className="phone-title">{v.vote.revote ? t.revoteTitle : t.votePrompt}</h2>
        <p className="muted">{fmt(t.mafiaMajorityShort, { need: Math.floor(alive / 2) + 1, n: alive })}</p>
        <PlayerRows ids={v.vote.candidates} selected={pick} name={name} indexOf={indexOf} onPick={setPick} />
        <div className="phone-actions">
          <button className="primary" disabled={!pick} onClick={() => send({ type: "action", action: "vote", payload: { target: pick } })}>{t.confirm}</button>
          <button className="ghost" onClick={() => send({ type: "action", action: "vote", payload: { target: "skip" } })}>{t.abstain}</button>
        </div>
      </>
    );
  } else if (v.phase === "result") {
    chip = v.result?.eliminated ? t.mafiaChipEliminated : t.mafiaChipTie;
    body = v.result?.eliminated
      ? <div className="card"><ResultSummary v={v} t={t} lang={lang} /></div>
      : <StateCard img="/pingo/expr-sad.svg" title={t.mafiaNoOneOut}><ResultSummary v={v} t={t} lang={lang} /></StateCard>;
  } else if (v.phase === "ended") {
    chip = t.mafiaChipOver;
    body = <StateCard img={v.winner === "mafia" ? "/pingo/expr-sad.svg" : "/pingo/pose-wave.svg"} title={v.winner === "mafia" ? t.mafiaWin : v.winner === "citizens" ? t.citizensWin : t.endGame} />;
  }

  const seeRoles = v.players.some((p) => p.role);
  return (
    <div className="stack mafia-phone">
      <PhaseBar chip={`${chip} · ${t.round} ${v.round}`} endsAt={endsAt} t={t} />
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
