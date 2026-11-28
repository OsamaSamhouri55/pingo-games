import type { SHHostView, SHPlayerView, Role, Policy, Power } from "@pingo/game-secret-hitler";
import type { Lang, STRINGS } from "./lib/i18n";
import { Reveal, fmt } from "./ui";

// سيكريت هيتلر (Secret Hitler): the app runs the game. Based on Secret Hitler by Goat, Wolf & Cabbage, CC BY-NC-SA 4.0.

type Strings = (typeof STRINGS)[Lang];
type Send = (msg: object) => void;

export function roleName(role: Role, _theme: "classic" | "neutral", t: Strings): string {
  return role === "liberal" ? t.shLiberal : role === "fascist" ? t.shFascist : t.shHitler;
}

const POWER_NAME = (p: Power | null, t: Strings) =>
  p === "peek" ? t.shPeek : p === "investigate" ? t.shInvestigate : p === "special" ? t.shSpecial : p === "execute" ? t.shExecute : "";

function Track({ label, filled, total, cls, powers, t }: { label: string; filled: number; total: number; cls: string; powers?: (Power | null)[]; t: Strings }) {
  return (
    <div className="sh-track">
      <p className="muted small" style={{ margin: "0 0 6px" }}>{label}: {filled}/{total}</p>
      <div className="sh-slots">
        {Array.from({ length: total }, (_, i) => (
          <div key={i} className={`sh-slot ${cls} ${i < filled ? "on" : ""}`}>
            {powers?.[i] ? <span className="sh-power">{POWER_NAME(powers[i], t)}</span> : null}
          </div>
        ))}
      </div>
    </div>
  );
}

function names(v: { players: { id: string; name: string }[] }) {
  const m = new Map(v.players.map((p) => [p.id, p.name]));
  return (id: string | null | undefined) => (id ? m.get(id) ?? "?" : "");
}

// ---------------------------------------------------------------- TV

export function SecretHitlerTable({ view: v, t, lang, send }: { view: SHHostView; t: Strings; lang: Lang; send: Send }) {
  const name = names(v);
  const phaseText = {
    nominate: t.shPhaseNominate, vote: t.shPhaseVote, president: t.shPhasePresident, chancellor: t.shPhaseChancellor,
    veto: t.shPhaseVeto, power: t.shPhasePower, ended: t.shPhaseEnded,
  }[v.phase];
  const alive = v.players.filter((p) => p.alive).length;
  return (
    <section className="stack">
      <div className="sh-head">
        <p className="sh-title">{t.shName}</p>
      </div>
      <div className="phase day"><p className="phase-title small-title">{phaseText}</p></div>
      <div className="card stack">
        <p className="big" style={{ margin: 0 }}>{t.shPresident}: <strong>{name(v.president)}</strong>{v.chancellor ? <> · {t.shChancellor}: <strong>{name(v.chancellor)}</strong></> : null}</p>
        {v.phase === "vote" && <p className="muted">{fmt(t.shVoted, { n: v.voted.length, total: alive })}</p>}
        {v.power && <p className="hint big">{POWER_NAME(v.power, t)}</p>}
        {v.lastVote && v.phase !== "vote" && (
          <p className="muted">{v.lastVote.passed ? t.shVotePassed : t.shVoteFailed}: {name(v.lastVote.president)} / {name(v.lastVote.chancellor)}</p>
        )}
        {v.lastEnacted && <p className="big">{t.shEnacted}: <span className={v.lastEnacted.policy === "L" ? "sh-lib-text" : "sh-fas-text"}>{v.lastEnacted.policy === "L" ? t.shLiberalPolicy : t.shFascistPolicy}</span>{v.lastEnacted.chaos ? ` (${t.shChaos})` : ""}</p>}
      </div>
      <Track label={t.shLiberalTrack} filled={v.liberal} total={5} cls="lib" t={t} />
      <Track label={t.shFascistTrack} filled={v.fascist} total={6} cls="fas" powers={v.powers} t={t} />
      <p className="muted">{t.shTracker}: {v.tracker}/3 · {t.shDeck}: {v.deckCount} · {t.shDiscard}: {v.discardCount}</p>
      <div className="card">
        {v.players.map((p) => (
          <div key={p.id} className={`player ${p.alive ? "" : "offline"}`}>
            <span className="name">{p.alive ? "" : "☠️ "}{p.name}</span>
            {p.role && <span className={`tag ${p.role === "liberal" ? "" : "tag-mafia"}`}>{roleName(p.role, v.theme, t)}</span>}
          </div>
        ))}
      </div>
      {v.winner && (
        <p className="phase-title">{v.winner.party === "liberal" ? t.shLiberalWin : t.shFascistWin}</p>
      )}
      <div className="row-gap">
        <button className="ghost" onClick={() => send({ type: "action", action: "end" })}>{v.phase === "ended" ? t.backToLobby : t.endGame}</button>
      </div>
      {v.phase === "ended" && <button className="primary" onClick={() => send({ type: "endGame" })}>{t.backToLobby}</button>}
      {v.phase === "ended" && null}
      {lang && null}
    </section>
  );
}

// ---------------------------------------------------------------- phone

function PickOne({ options, label, name, onPick }: { options: string[]; label: string; name: (id: string) => string; onPick: (id: string) => void }) {
  return (
    <div className="stack">
      <p className="big" style={{ margin: 0 }}>{label}</p>
      <div className="chips">
        {options.map((id) => <button key={id} className="ghost" onClick={() => onPick(id)}>{name(id)}</button>)}
      </div>
    </div>
  );
}

export function SecretHitlerPhone({ view: v, t, lang, send }: { view: SHPlayerView; t: Strings; lang: Lang; send: Send }) {
  const name = names(v);
  const act = (action: string, payload?: object) => send({ type: "action", action, payload });
  const role = roleName(v.me.role, v.theme, t);
  const fascist = v.me.party === "fascist";
  const alive = v.me.alive;
  let body: React.ReactNode = null;

  if (v.phase === "ended") {
    body = <p className="card big">{v.winner?.party === "liberal" ? t.shLiberalWin : t.shFascistWin}</p>;
  } else if (!alive) {
    body = <p className="card big">☠️ {t.youAreDead}</p>;
  } else if (v.phase === "nominate" && v.president === v.me.id) {
    body = <PickOne options={v.eligible} label={t.shNominate} name={name} onPick={(id) => act("nominate", { target: id })} />;
  } else if (v.phase === "vote") {
    body = v.myVote === null
      ? (
        <div className="card stack">
          <p className="big" style={{ margin: 0 }}>{fmt(t.shVoteFor, { name: name(v.chancellor) })}</p>
          <div className="row-gap">
            <button className="primary" onClick={() => act("vote", { ja: true })}>{t.shYes}</button>
            <button className="ghost" onClick={() => act("vote", { ja: false })}>{t.shNo}</button>
          </div>
        </div>
      )
      : <p className="card big">{t.shVoteSent}</p>;
  } else if (v.phase === "president" && v.president === v.me.id && v.hand) {
    body = (
      <div className="card stack">
        <p className="big" style={{ margin: 0 }}>{t.shDiscardPrompt}</p>
        <PolicyRow hand={v.hand} t={t} onPick={(i) => act("discard", { index: i })} />
      </div>
    );
  } else if (v.phase === "chancellor" && v.chancellor === v.me.id && v.hand) {
    body = (
      <div className="card stack">
        <p className="big" style={{ margin: 0 }}>{t.shEnactPrompt}</p>
        <PolicyRow hand={v.hand} t={t} onPick={(i) => act("enact", { index: i })} />
        {v.vetoUnlocked && !v.vetoRequested && <button className="ghost" onClick={() => act("veto")}>{t.shVetoAsk}</button>}
      </div>
    );
  } else if (v.phase === "veto" && v.president === v.me.id) {
    body = (
      <div className="card stack">
        <p className="big" style={{ margin: 0 }}>{t.shVetoAnswer}</p>
        <div className="row-gap">
          <button className="primary" onClick={() => act("vetoAnswer", { accept: true })}>{t.shVetoAccept}</button>
          <button className="ghost" onClick={() => act("vetoAnswer", { accept: false })}>{t.shVetoRefuse}</button>
        </div>
      </div>
    );
  } else if (v.phase === "power" && v.president === v.me.id) {
    if (v.peek) {
      body = (
        <div className="card stack">
          <p className="big" style={{ margin: 0 }}>{t.shPeekTitle}</p>
          <div className="sh-hand">{v.peek.map((p, i) => <span key={i} className={`sh-card ${p === "L" ? "lib" : "fas"}`}>{p === "L" ? t.shLiberalPolicy : t.shFascistPolicy}</span>)}</div>
          <button className="primary" onClick={() => act("peekDone")}>{t.shDone}</button>
        </div>
      );
    } else if (v.power === "investigate") {
      body = <PickOne options={v.eligible} label={t.shInvestigatePrompt} name={name} onPick={(id) => act("investigate", { target: id })} />;
    } else if (v.power === "special") {
      body = <PickOne options={v.eligible} label={t.shSpecialPrompt} name={name} onPick={(id) => act("special", { target: id })} />;
    } else if (v.power === "execute") {
      body = <PickOne options={v.eligible} label={t.shExecutePrompt} name={name} onPick={(id) => act("execute", { target: id })} />;
    }
  } else {
    body = <p className="card big">{t.shWait}</p>;
  }

  return (
    <div className="stack">
      <Reveal hiddenLabel={t.tapToReveal} hideLabel={t.tapToHide}>
        <span className="muted">{t.yourRole}</span>
        <span className={`role ${fascist ? "role-mafia" : ""}`}>{role}</span>
        {v.knows.length > 0 && (
          <span className="team">{t.shKnows}: {v.knows.map((k) => `${name(k.id)} (${roleName(k.role, v.theme, t)})`).join(lang === "ar" ? "، " : ", ")}</span>
        )}
      </Reveal>
      {v.investigations.length > 0 && (
        <div className="card">
          <p className="muted">{t.shInvestigated}</p>
          {v.investigations.map((iv, i) => <p key={i} style={{ margin: "4px 0" }}>{name(iv.target)}: {iv.party === "liberal" ? t.shLiberal : t.shFascist}</p>)}
        </div>
      )}
      {body}
    </div>
  );
}

function PolicyRow({ hand, t, onPick }: { hand: Policy[]; t: Strings; onPick: (i: number) => void }) {
  return (
    <div className="sh-hand">
      {hand.map((p, i) => (
        <button key={i} className={`sh-card ${p === "L" ? "lib" : "fas"}`} onClick={() => onPick(i)}>
          {p === "L" ? t.shLiberalPolicy : t.shFascistPolicy}
        </button>
      ))}
    </div>
  );
}
