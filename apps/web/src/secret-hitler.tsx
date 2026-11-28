import { useEffect, useState } from "react";
import type { SHHostView, SHPlayerView, Role, Policy, Power } from "@pingo/game-secret-hitler";
import type { Lang, STRINGS } from "./lib/i18n";
import { Avatar, PhaseBar, PlayerRows, StateCard } from "./game-ui";
import { Reveal, fmt } from "./ui";

// سيكريت هيتلر (Secret Hitler), design: sh. The app runs the game; each phone shows only its own step.
// Phone: pick a card or a player, then confirm. TV: the two tracks, the election tracker, the vote, the winner.

type Strings = (typeof STRINGS)[Lang];
type Send = (msg: object) => void;

export function roleName(role: Role, _theme: "classic" | "neutral", t: Strings): string {
  return role === "liberal" ? t.shLiberal : role === "fascist" ? t.shFascist : t.shHitler;
}

const POWER_NAME = (p: Power | null, t: Strings) =>
  p === "peek" ? t.shPeek : p === "investigate" ? t.shInvestigate : p === "special" ? t.shSpecial : p === "execute" ? t.shExecute : "";

function names(v: { players: { id: string; name: string }[] }) {
  const m = new Map(v.players.map((p) => [p.id, p.name]));
  return (id: string | null | undefined) => (id ? m.get(id) ?? "?" : "");
}
const indexer = (v: { players: { id: string }[] }) => (id: string) => v.players.findIndex((p) => p.id === id);

function whyText(v: { winner: SHHostView["winner"] }, t: Strings) {
  const w = v.winner;
  if (!w) return "";
  if (w.reason === "hitler_executed") return t.shWhyExecuted;
  if (w.reason === "hitler_elected") return t.shWhyElected;
  return w.party === "liberal" ? t.shWhyLibPolicies : t.shWhyFasPolicies;
}

// ---------------------------------------------------------------- TV

function Track({ label, filled, total, cls, powers, t }: { label: string; filled: number; total: number; cls: "lib" | "fas"; powers?: (Power | null)[]; t: Strings }) {
  const letter = cls === "lib" ? "L" : "F";
  return (
    <div className="sh-row">
      <span className="sh-row-label">{label}</span>
      <div className="sh-slots" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 84px))` }}>
        {Array.from({ length: total }, (_, i) => {
          const power = powers?.[i] ?? null;
          const on = i < filled;
          return (
            <div key={i} className={`sh-slot ${cls} ${on ? "on" : ""} ${power && !on ? "power" : ""}`} title={power ? POWER_NAME(power, t) : undefined}>
              {on ? letter : power ? "★" : i + 1}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Tracker({ n, t }: { n: number; t: Strings }) {
  return (
    <div className="sh-row">
      <span className="sh-row-label">{t.shTracker}</span>
      <span className="sh-dots" aria-label={`${n}/3`}>{[0, 1, 2].map((i) => <span key={i} className={`sh-dot ${i < n ? "on" : ""}`} />)}</span>
    </div>
  );
}

export function SecretHitlerTable({ view: v, t, send }: { view: SHHostView; t: Strings; lang: Lang; send: Send }) {
  const name = names(v);
  const indexOf = indexer(v);
  const alive = v.players.filter((p) => p.alive);

  if (v.phase === "ended" && v.winner) {
    const lib = v.winner.party === "liberal";
    return (
      <section className="stack mafia-tv">
        <PhaseBar chip={t.shPhaseEnded} t={t} />
        <div className="sh-over">
          <img src={lib ? "/pingo/pose-wave.svg" : "/pingo/expr-suspicious.svg"} alt="" width={160} height={200} />
          <div>
            <h2 className={`tv-headline ${lib ? "" : "sh-fas-head"}`} style={{ textAlign: "start" }}>{lib ? t.shLiberalWin : t.shFascistWin}</h2>
            <p className="muted">{whyText(v, t)}</p>
          </div>
        </div>
        <div className="sh-roles">
          {v.players.map((p) => (
            <div key={p.id} className={`card-row ${p.alive ? "" : "out-row"}`}>
              <span className="name">{p.name}</span>
              {p.role && <span className={`tag ${p.role === "liberal" ? "" : "tag-mafia"}`}>{roleName(p.role, v.theme, t)}</span>}
            </div>
          ))}
        </div>
        <div className="row-gap"><button className="primary" onClick={() => send({ type: "endGame" })}>{t.backToLobby}</button></div>
      </section>
    );
  }

  const phaseText = {
    nominate: t.shPhaseNominate, vote: t.shPhaseVote, president: t.shPhasePresident, chancellor: t.shPhaseChancellor,
    veto: t.shPhaseVeto, power: t.shPhasePower, ended: t.shPhaseEnded,
  }[v.phase];

  return (
    <section className="stack mafia-tv">
      <div className="row-between">
        <span className="chip">{phaseText}</span>
        {v.phase === "vote"
          ? <span className="muted">{fmt(t.shVoted, { n: v.voted.length, total: alive.length })}</span>
          : v.lastEnacted && <span className="chip chip-accent">{v.lastEnacted.policy === "L" ? t.shLiberalPolicy : t.shFascistPolicy}{v.lastEnacted.chaos ? ` · ${t.shChaos}` : ""}</span>}
      </div>
      {v.phase === "vote" ? (
        <>
          <div className="sh-vote-grid">
            {alive.map((p) => (
              <div key={p.id} className={`sh-voter ${v.voted.includes(p.id) ? "on" : ""}`}>
                <Avatar name={p.name} index={indexOf(p.id)} /><span>{p.name}</span>
              </div>
            ))}
          </div>
          <h2 className="sh-gov">{fmt(t.shGovernment, { p: name(v.president), c: name(v.chancellor) })}</h2>
          <p className="muted" style={{ margin: 0 }}>{t.shVoteHint}</p>
        </>
      ) : (
        <>
          <div className="sh-board">
            <Track label={t.shLiberal} filled={v.liberal} total={5} cls="lib" t={t} />
            <Track label={t.shFascist} filled={v.fascist} total={6} cls="fas" powers={v.powers} t={t} />
            <Tracker n={v.tracker} t={t} />
          </div>
          <h2 className="sh-gov">
            {t.shPresident}: {name(v.president)}{v.chancellor ? ` · ${t.shChancellor}: ${name(v.chancellor)}` : ""}
          </h2>
          {v.power && <p className="hint big" style={{ margin: 0 }}>{fmt(t.shPowerNow, { power: POWER_NAME(v.power, t) })}</p>}
          {v.lastVote && (
            <p className="muted" style={{ margin: 0 }}>{v.lastVote.passed ? t.shVotePassed : t.shVoteFailed}: {name(v.lastVote.president)} / {name(v.lastVote.chancellor)}</p>
          )}
          <p className="muted small" style={{ margin: 0 }}>{t.shDeck}: {v.deckCount} · {t.shDiscard}: {v.discardCount}</p>
          {v.executed.length > 0 && <p className="muted small" style={{ margin: 0 }}>☠️ {v.executed.map(name).join(" · ")}</p>}
        </>
      )}
      <div className="row-gap"><button className="ghost" onClick={() => send({ type: "action", action: "end" })}>{t.endGame}</button></div>
    </section>
  );
}

// ---------------------------------------------------------------- phone

// Pick a player, then confirm.
function PickPlayer({ chip, title, hint, options, button, v, t, onPick }: {
  chip: string; title: string; hint?: string; options: string[]; button: string; v: SHPlayerView; t: Strings; onPick: (id: string) => void;
}) {
  const [pick, setPick] = useState<string | null>(null);
  return (
    <div className="stack">
      <PhaseBar chip={chip} t={t} />
      <h2 className="phone-title">{title}</h2>
      {hint && <p className="muted" style={{ margin: 0, textAlign: "center" }}>{hint}</p>}
      <PlayerRows ids={options} selected={pick} name={names(v)} indexOf={indexer(v)} onPick={setPick} />
      <button className="primary" disabled={!pick} onClick={() => pick && onPick(pick)}>{button}</button>
    </div>
  );
}

// Pick a policy card, then confirm.
function PickPolicy({ chip, title, hint, hand, button, t, extra, onPick }: {
  chip: string; title: string; hint: string; hand: Policy[]; button: string; t: Strings; extra?: React.ReactNode; onPick: (i: number) => void;
}) {
  const [pick, setPick] = useState<number | null>(null);
  useEffect(() => setPick(null), [hand.join("")]);
  return (
    <div className="stack">
      <PhaseBar chip={chip} t={t} />
      <h2 className="phone-title">{title}</h2>
      <p className="muted" style={{ margin: 0, textAlign: "center" }}>{hint}</p>
      <div className="sh-hand" style={{ gridTemplateColumns: `repeat(${hand.length}, 1fr)` }}>
        {hand.map((p, i) => (
          <button key={i} className={`sh-card ${p === "L" ? "lib" : "fas"} ${pick === i ? "picked" : ""}`} aria-pressed={pick === i} onClick={() => setPick(i)}>
            {p === "L" ? t.shLiberalPolicy : t.shFascistPolicy}
          </button>
        ))}
      </div>
      <button className="primary" disabled={pick === null} onClick={() => pick !== null && onPick(pick)}>{button}</button>
      {extra}
    </div>
  );
}

function RoleCard({ v, t, lang }: { v: SHPlayerView; t: Strings; lang: Lang }) {
  const name = names(v);
  const role = v.me.role;
  const hint = role === "liberal" ? t.shRoleLiberal : role === "fascist" ? t.shRoleFascist : t.shRoleHitler;
  return (
    <Reveal hiddenLabel={t.tapToReveal} hideLabel={t.tapToHide}>
      <span className="muted">{t.yourRole}</span>
      <span className={`role ${v.me.party === "fascist" ? "role-mafia" : ""}`}>{roleName(role, v.theme, t)}</span>
      <span className="small">{hint}</span>
      {v.knows.length > 0 && (
        <span className="team">{t.shKnows}: {v.knows.map((k) => `${name(k.id)} (${roleName(k.role, v.theme, t)})`).join(lang === "ar" ? "، " : ", ")}</span>
      )}
    </Reveal>
  );
}

export function SecretHitlerPhone({ view: v, t, lang, send }: { view: SHPlayerView; t: Strings; lang: Lang; send: Send }) {
  const name = names(v);
  const act = (action: string, payload?: object) => send({ type: "action", action, payload });
  const me = v.me.id;
  let body: React.ReactNode;

  if (v.phase === "ended") {
    const won = v.winner?.party === v.me.party;
    body = <StateCard img={won ? "/pingo/pose-wave.svg" : "/pingo/expr-sad.svg"} title={v.winner?.party === "liberal" ? t.shLiberalWin : t.shFascistWin} hint={whyText(v, t)} />;
  } else if (!v.me.alive) {
    body = <StateCard img="/pingo/pose-sleep.svg" title={t.youAreDead} />;
  } else if (v.phase === "nominate" && v.president === me) {
    body = <PickPlayer key="nominate" chip={t.shChipNominate} title={t.shNominate} hint={fmt(t.shPresidentIs, { name: name(me) })}
      options={v.eligible} button={t.shNominateBtn} v={v} t={t} onPick={(id) => act("nominate", { target: id })} />;
  } else if (v.phase === "vote") {
    body = v.myVote === null ? (
      <div className="stack">
        <PhaseBar chip={t.shChipVote} t={t} />
        <h2 className="phone-title">{fmt(t.shGovernment, { p: name(v.president), c: name(v.chancellor) })}</h2>
        <p className="muted" style={{ margin: 0, textAlign: "center" }}>{t.shVoteHint}</p>
        <p className="muted small" style={{ margin: 0, textAlign: "center" }}>{fmt(t.shVoted, { n: v.voted.length, total: v.players.filter((p) => p.alive).length })}</p>
        <div className="sh-vote-buttons">
          <button className="primary" onClick={() => act("vote", { ja: true })}>{t.shYes}</button>
          <button className="ghost" onClick={() => act("vote", { ja: false })}>{t.shNo}</button>
        </div>
      </div>
    ) : <StateCard img="/pingo/pose-wave.svg" title={t.shVoteSent} hint={fmt(t.shVoted, { n: v.voted.length, total: v.players.filter((p) => p.alive).length })} />;
  } else if (v.phase === "president" && v.president === me && v.hand) {
    body = <PickPolicy chip={t.shChipPresident} title={t.shDiscardPrompt} hint={t.shDiscardHint} hand={v.hand} button={t.shDiscardThis} t={t}
      onPick={(i) => act("discard", { index: i })} />;
  } else if (v.phase === "chancellor" && v.chancellor === me && v.hand) {
    const canVeto = v.vetoUnlocked && !v.vetoRequested;
    body = <PickPolicy chip={t.shChipChancellor} title={t.shEnactPrompt} hint={t.shEnactHint} hand={v.hand} button={t.shEnactThis} t={t}
      onPick={(i) => act("enact", { index: i })}
      extra={canVeto ? <button className="ghost" onClick={() => act("veto")}>{t.shVetoAsk}</button> : undefined} />;
  } else if (v.phase === "veto" && v.president === me) {
    body = (
      <div className="stack">
        <PhaseBar chip={t.shChipVeto} t={t} />
        <h2 className="phone-title">{t.shVetoAnswer}</h2>
        <p className="muted" style={{ margin: 0, textAlign: "center" }}>{t.shVetoHint}</p>
        <div className="sh-vote-buttons">
          <button className="primary" onClick={() => act("vetoAnswer", { accept: true })}>{t.shVetoAccept}</button>
          <button className="ghost" onClick={() => act("vetoAnswer", { accept: false })}>{t.shVetoRefuse}</button>
        </div>
      </div>
    );
  } else if (v.phase === "power" && v.president === me) {
    if (v.peek) {
      body = (
        <div className="stack">
          <PhaseBar chip={t.shChipPower} t={t} />
          <h2 className="phone-title">{t.shPeekTitle}</h2>
          <div className="sh-hand" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
            {v.peek.map((p, i) => <span key={i} className={`sh-card ${p === "L" ? "lib" : "fas"}`}>{p === "L" ? t.shLiberalPolicy : t.shFascistPolicy}</span>)}
          </div>
          <button className="primary" onClick={() => act("peekDone")}>{t.shDone}</button>
        </div>
      );
    } else if (v.power === "investigate") {
      body = <PickPlayer key="inv" chip={t.shChipPower} title={t.shInvestigatePrompt} hint={t.shInvestigateHint} options={v.eligible}
        button={t.shInvestigateBtn} v={v} t={t} onPick={(id) => act("investigate", { target: id })} />;
    } else if (v.power === "special") {
      body = <PickPlayer key="sp" chip={t.shChipPower} title={t.shSpecialPrompt} options={v.eligible}
        button={t.shChooseBtn} v={v} t={t} onPick={(id) => act("special", { target: id })} />;
    } else {
      body = <PickPlayer key="ex" chip={t.shChipPower} title={t.shExecutePrompt} options={v.eligible}
        button={t.shExecuteBtn} v={v} t={t} onPick={(id) => act("execute", { target: id })} />;
    }
  } else if (v.chancellor === me && (v.phase === "president" || v.phase === "power")) {
    body = <StateCard img="/pingo/pose-wave.svg" title={t.shYouChancellor} hint={t.shWaitPresident} />;
  } else if (v.president === me && (v.phase === "chancellor" || v.phase === "veto")) {
    body = <StateCard img="/pingo/pose-wave.svg" title={t.shYouPresident} hint={t.shWaitChancellor} />;
  } else {
    const phaseText = {
      nominate: t.shPhaseNominate, vote: t.shPhaseVote, president: t.shPhasePresident, chancellor: t.shPhaseChancellor,
      veto: t.shPhaseVeto, power: t.shPhasePower, ended: t.shPhaseEnded,
    }[v.phase];
    body = <StateCard img="/pingo/expr-suspicious.svg" title={phaseText} hint={t.shWait} />;
  }

  return (
    <div className="stack">
      {v.phase !== "ended" && <RoleCard v={v} t={t} lang={lang} />}
      {v.investigations.length > 0 && (
        <div className="stack">
          <p className="muted small" style={{ margin: 0 }}>{t.shInvestigated}</p>
          {v.investigations.map((iv, i) => (
            <div key={i} className="card-row"><span className="name">{name(iv.target)}</span><span className={iv.party === "liberal" ? "sh-lib-text" : "sh-fas-text"}>{iv.party === "liberal" ? t.shLiberal : t.shFascist}</span></div>
          ))}
        </div>
      )}
      {body}
    </div>
  );
}
