import { useEffect, useState } from "react";
import type { DakheelHostView, DakheelPlayerView } from "@pingo/game-dakheel";
import type { Lang, STRINGS } from "./lib/i18n";
import { Avatar, PhaseBar, PlayerRows, StateCard } from "./game-ui";
import { fmt, Reveal } from "./ui";

// الدخيل (Al-Dakheel), design: dakheel. Talking with a speaker turn, then a secret vote, then the reveal.

type Strings = (typeof STRINGS)[Lang];
type Send = (msg: object) => void;
const nameOf = (n: { ar: string; en: string } | undefined, lang: Lang) => (n ? n[lang] : "");

function Result({ v, t, lang }: { v: DakheelHostView | DakheelPlayerView; t: Strings; lang: Lang }) {
  const spies = (v.spies ?? []).join(lang === "ar" ? "، " : ", ");
  const word = nameOf(v.word, lang);
  const title = v.winner === "citizens" ? t.dkCitizensWin : v.winner === "spies" ? fmt(t.dkSpyWas, { names: spies }) : fmt(t.dkSpyWas, { names: spies });
  const sub = v.winner === "citizens" ? fmt(t.dkCaught, { name: v.accused ?? "", word })
    : v.winner === "spies" ? fmt(t.dkSpiesWin, { word }) : fmt(t.dkWordWas, { word });
  return (
    <div className="mafia-over">
      <img src={v.winner === "citizens" ? "/pingo/pose-wave.svg" : "/pingo/expr-suspicious.svg"} alt="" width={120} height={150} />
      <div>
        <h2 className="tv-headline" style={{ margin: 0 }}>{title}</h2>
        <p className="muted">{sub}</p>
      </div>
    </div>
  );
}

export function DakheelTable({ view: v, t, lang, send }: { view: DakheelHostView; t: Strings; lang: Lang; send: Send }) {
  const act = (action: string) => send({ type: "action", action });
  const chip = v.stage === "talking" ? t.dkChipTalking : v.stage === "vote" ? t.dkChipVote : t.dkChipOver;
  return (
    <section className="stack mafia-tv">
      <PhaseBar chip={chip} endsAt={v.stage === "talking" ? v.endsAt : null} t={t} />
      <div className="mafia-tiles">
        {v.players.map((p, i) => (
          <div key={p.id} className={`mafia-tile ${v.stage === "talking" && p.name === v.speaker ? "speaking" : ""} ${v.stage === "vote" && !p.voted ? "dead" : ""}`}>
            <Avatar name={p.name} index={i} />
            <span className="name">{p.name}</span>
          </div>
        ))}
      </div>
      {v.stage === "talking" && (
        <>
          <h2 className="tv-headline">{fmt(t.dkSpeaking, { name: v.speaker })}</h2>
          <p className="muted">{fmt(t.dkCategorySpies, { category: nameOf(v.category, lang), n: v.spyCount })}</p>
          <div className="row-gap">
            <button className="ghost" onClick={() => act("nextSpeaker")}>{t.dkNextSpeaker}</button>
            <button className="primary" onClick={() => act("startVote")}>{t.dkStartVote}</button>
          </div>
        </>
      )}
      {v.stage === "vote" && (
        <>
          <h2 className="tv-headline">{t.dkVoteTitle}</h2>
          <p className="muted">{fmt(t.dkVoted, { n: v.votedCount, total: v.playerCount })}</p>
          <button className="primary" onClick={() => act("reveal")}>{t.reveal}</button>
        </>
      )}
      {v.stage === "revealed" && (
        <>
          <Result v={v} t={t} lang={lang} />
          {(v.counts ?? []).map((c) => <p key={c.name} className="tally"><strong>{c.name}</strong>: {c.votes}</p>)}
        </>
      )}
      <div className="row-gap">
        {v.stage === "talking" && <button className="ghost" onClick={() => act("reveal")}>{t.dkRevealNow}</button>}
        <button className="ghost" onClick={() => send({ type: "endGame" })}>{t.backToLobby}</button>
      </div>
    </section>
  );
}

export function DakheelPhone({ view: v, t, lang, send }: { view: DakheelPlayerView; t: Strings; lang: Lang; send: Send }) {
  const [pick, setPick] = useState<string | null>(v.myVote);
  useEffect(() => setPick(v.myVote), [v.myVote, v.stage]);
  const meIndex = (id: string) => Math.max(0, v.players.findIndex((p) => p.id === id));
  const name = (id: string) => v.players.find((p) => p.id === id)?.name ?? "";
  const chip = v.stage === "talking" ? t.dkChipTalking : v.stage === "vote" ? t.dkChipVote : t.dkChipOver;

  if (v.stage === "revealed") return <div className="stack"><PhaseBar chip={chip} t={t} /><Result v={v} t={t} lang={lang} /></div>;
  return (
    <div className="stack mafia-phone">
      <PhaseBar chip={chip} endsAt={v.stage === "talking" ? v.endsAt : null} t={t} />
      <Reveal hiddenLabel={t.dkTapWord} hideLabel={t.tapToHide}>
        {v.spy ? (
          <span className="word-card spy">
            <img src="/pingo/expr-suspicious.svg" alt="" width={90} height={113} />
            <strong>{t.youAreSpy}</strong>
            <span>{t.spyHint}</span>
          </span>
        ) : (
          <span className="word-card">
            <span className="small">{t.theWord}</span>
            <strong>{nameOf(v.word, lang)}</strong>
            <span className="small">{t.dkWordHint}</span>
          </span>
        )}
      </Reveal>
      {v.stage === "talking" && <p className="muted" style={{ textAlign: "center" }}>{fmt(t.dkSpeaking, { name: v.speaker })}</p>}
      {v.stage === "vote" && (
        v.myVote ? <StateCard img="/pingo/pose-sleep.svg" title={fmt(t.dkYouVoted, { name: name(v.myVote) })} hint={t.dkChangeVote} /> : null
      )}
      {v.stage === "vote" && (
        <>
          <h2 className="phone-title">{t.dkVoteTitlePhone}</h2>
          <p className="muted" style={{ textAlign: "center", margin: 0 }}>{t.dkVoteHint}</p>
          <PlayerRows ids={v.players.map((p) => p.id).filter((id) => id !== v.me)} selected={pick}
            name={name} indexOf={meIndex} onPick={setPick} />
          <div className="phone-actions">
            <button className="primary" disabled={!pick || pick === v.myVote} onClick={() => send({ type: "action", action: "vote", payload: { target: pick } })}>{t.dkVote}</button>
          </div>
        </>
      )}
    </div>
  );
}
