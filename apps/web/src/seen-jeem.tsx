import { type SJCategoryId, type SJHostView, type SJPlayerView, type Text } from "@pingo/game-seen-jeem";
import { SJ_CATEGORIES } from "@pingo/game-seen-jeem/categories";
import type { Lang, STRINGS } from "./lib/i18n";
import { fmt, useCountdown, num } from "./ui";
import { CategoryBoard, Lifelines } from "./quiz-board";

// جاوب صح (Answer right), as on the show: no answer options. Teams buzz, answer out loud, the host judges.

type Strings = (typeof STRINGS)[Lang];
type Send = (msg: object) => void;
type View = SJHostView | SJPlayerView;

export const TEAM_COLOURS = ["var(--color-team-1)", "var(--color-team-2)", "var(--color-team-3)", "var(--color-team-4)", "var(--color-team-5)", "var(--color-team-6)", "var(--color-team-7)", "var(--color-team-8)", "var(--color-team-9)", "var(--color-team-10)"];
const catName = (id: SJCategoryId, lang: Lang) => SJ_CATEGORIES.find((c) => c.id === id)?.[lang] ?? id;
const tx = (x: Text | undefined | null, lang: Lang) => (x ? x[lang] : "");

function useNames(v: View, t: Strings) {
  const players = new Map(v.players.map((p) => [p.id, p.name]));
  const player = (id: string | null | undefined) => (id ? players.get(id) ?? "?" : "");
  const team = (id: string | null | undefined) => {
    const tm = v.teams.find((x) => x.id === id);
    if (!tm) return "";
    return v.solo ? player(tm.members[0]) : fmt(t.teamN, { n: v.teams.indexOf(tm) + 1 });
  };
  const colour = (id: string | null | undefined) => TEAM_COLOURS[(v.teams.find((x) => x.id === id)?.colour ?? 0) % TEAM_COLOURS.length];
  return { player, team, colour };
}

// onAdjust (the big screen only): the host corrects a team's score by 100.
function Scoreboard({ v, t, highlight, onAdjust }: { v: View; t: Strings; highlight?: string | null; onAdjust?: (teamId: string, delta: number) => void }) {
  const { team, colour, player } = useNames(v, t);
  return (
    <div className="scoreboard">
      {v.teams.map((tm) => (
        <div key={tm.id} className={`score-chip ${highlight === tm.id ? "active" : ""}`} style={{ borderColor: colour(tm.id) }}>
          <span className="score-name" style={{ color: colour(tm.id) }}>{team(tm.id)}</span>
          {onAdjust ? (
            <span className="qb-score">
              <button className="qb-adj" aria-label={`${t.qbMinus} · ${team(tm.id)}`} onClick={() => onAdjust(tm.id, -100)}>−</button>
              <span className="score-value">{num(tm.score, t)}</span>
              <button className="qb-adj" aria-label={`${t.qbPlus} · ${team(tm.id)}`} onClick={() => onAdjust(tm.id, 100)}>+</button>
            </span>
          ) : <span className="score-value">{num(tm.score, t)}</span>}
          {!v.solo && <span className="muted small">{tm.members.map(player).join("، ")}</span>}
        </div>
      ))}
    </div>
  );
}

function Countdown({ endsAt, t }: { endsAt: number; t: Strings }) {
  const { left, text } = useCountdown(endsAt);
  return <span className="sj-timer">{left > 0 ? text : t.timeUp}</span>;
}

function QuestionCard({ v, t, lang }: { v: View; t: Strings; lang: Lang }) {
  const c = v.current!;
  const { team, player, colour } = useNames(v, t);
  let status: React.ReactNode = null;
  if (c.stage === "buzz") status = <span>{c.locked.length ? t.stealOpen : t.buzzOpen}</span>;
  if (c.stage === "answer" && c.answering) {
    status = (
      <span style={{ color: colour(c.answering.teamId) }}>
        {c.answering.playerId ? fmt(t.buzzed, { name: player(c.answering.playerId) }) : fmt(t.answeringNow, { team: team(c.answering.teamId) })} · <Countdown endsAt={c.endsAt} t={t} />
      </span>
    );
  }
  if (c.stage === "revealed") {
    status = c.winner
      ? <span style={{ color: colour(c.winner) }}>{fmt(t.gotIt, { team: team(c.winner), points: c.value })}</span>
      : <span>{t.nobodyGotIt}</span>;
  }
  const q = c.question;
  return (
    <div className="sj-card stack">
      <div className="row-between muted">
        <span>{catName(q.category, lang)}{v.quick ? ` · ${fmt(t.questionOf, { i: v.quick.index + 1, n: v.quick.total })}` : ""}</span>
        <span className="sj-value">{c.double ? `${t.doubleCell} ` : ""}{num(c.value, t)}</span>
      </div>
      <p className="sj-question">{tx(q.text, lang)}</p>
      {q.image && <img className="sj-image" src={q.image} alt="" />}
      {q.hint && <p className="sj-hint">{tx(q.hint, lang)}</p>}
      {q.clues && q.clues.length > 0 && <ol className="sj-clues">{q.clues.map((cl, i) => <li key={i}>{cl[lang]}</li>)}</ol>}
      {q.items && <ul className="sj-items">{q.items.map((it, i) => <li key={i}>{it[lang]}</li>)}</ul>}
      {c.answer && <p className="big">{t.answerWas}: <strong>{tx(c.answer.text, lang)}</strong></p>}
      <p className="sj-status">{status}</p>
    </div>
  );
}

function Board({ v, t, lang, send }: { v: SJHostView; t: Strings; lang: Lang; send?: Send }) {
  const b = v.board!;
  const { team, colour } = useNames(v, t);
  return (
    <div className="stack">
      <p className="big" style={{ color: colour(b.turn), margin: 0 }}>{fmt(t.boardTurn, { team: team(b.turn) })}</p>
      {send && <Lifelines only={["double"]} ll={v.lifelines[b.turn]} t={t} onUse={(k) => send({ type: "action", action: "lifeline", payload: { kind: k } })} />}
      {v.armedDouble && <p className="muted" style={{ margin: 0 }}>{t.lfArmed}</p>}
      <CategoryBoard
        cats={b.categories.map((c, ci) => ({ label: catName(c, lang), cells: b.cells[ci] }))}
        sides={[[0, 1, 2, 3, 4], []]}
        onPick={send ? (ci, row) => send({ type: "action", action: "pick", payload: { category: ci, row } }) : undefined}
      />
    </div>
  );
}

function FinalTable({ v, t, lang, send }: { v: SJHostView; t: Strings; lang: Lang; send: Send }) {
  const f = v.final!;
  const { team, colour } = useNames(v, t);
  const total = v.teams.length;
  return (
    <div className="sj-card stack">
      <p className="phase-title small-title">{t.finalTitle}</p>
      <p className="muted">{t.category}: {catName(f.category, lang)}</p>
      {f.stage === "wager" && (
        <>
          <p className="big">{t.finalWager}</p>
          <p className="muted">{fmt(t.wagered, { n: f.wagered.length, total })}</p>
          <button className="primary" onClick={() => send({ type: "action", action: "next" })}>{t.showQuestion}</button>
        </>
      )}
      {f.question && <p className="sj-question">{tx(f.question.text, lang)}</p>}
      {f.stage === "answer" && (
        <>
          <p className="muted">{t.finalSayAnswer}</p>
          <button className="primary" onClick={() => send({ type: "action", action: "next" })}>{t.finalJudgeNow}</button>
        </>
      )}
      {f.stage === "judge" && f.results && (
        <>
          {f.answer && <p className="big">{t.answerWas}: <strong>{tx(f.answer.text, lang)}</strong></p>}
          {f.results.map((r) => (
            <div key={r.teamId} className="row-between sj-result">
              <span style={{ color: colour(r.teamId) }}><strong>{team(r.teamId)}</strong> ({r.wager})</span>
              {r.correct === null ? (
                <span className="row-gap">
                  <button className="primary" aria-label={fmt(t.judgeCorrectFor, { name: team(r.teamId) })} onClick={() => send({ type: "action", action: "finalJudge", payload: { teamId: r.teamId, correct: true } })}>✅</button>
                  <button className="ghost" aria-label={fmt(t.judgeWrongFor, { name: team(r.teamId) })} onClick={() => send({ type: "action", action: "finalJudge", payload: { teamId: r.teamId, correct: false } })}>❌</button>
                </span>
              ) : <span>{r.correct ? "✅" : "❌"}</span>}
            </div>
          ))}
          <button className="primary" disabled={f.results.some((r) => r.correct === null)} onClick={() => send({ type: "action", action: "next" })}>{t.finish}</button>
        </>
      )}
    </div>
  );
}

function Winners({ v, t }: { v: View; t: Strings }) {
  const { team, colour } = useNames(v, t);
  return (
    <div className="sj-card stack">
      <p className="phase-title">🏆 {v.winners.map((w) => team(w)).join(" · ")}</p>
      {[...v.teams].sort((a, b) => b.score - a.score).map((tm) => (
        <p key={tm.id} className="big row-between" style={{ margin: 0 }}><span style={{ color: colour(tm.id) }}>{team(tm.id)}</span><span>{num(tm.score, t)}</span></p>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- TV

export function SeenJeemTable({ view: v, t, lang, send }: { view: SJHostView; t: Strings; lang: Lang; send: Send }) {
  const c = v.current;
  const act = (action: string, payload?: object) => send({ type: "action", action, payload });
  return (
    <section className="stack">
      <Scoreboard v={v} t={t} highlight={c?.answering?.teamId ?? null} onAdjust={(teamId, delta) => act("adjust", { teamId, delta })} />
      {v.round === "done" ? <Winners v={v} t={t} /> : v.round === "final" ? <FinalTable v={v} t={t} lang={lang} send={send} /> : c ? (
        <>
          <QuestionCard v={v} t={t} lang={lang} />
          {c.cell && c.stage !== "revealed" && v.board && (
            <Lifelines only={["run", "call"]} ll={v.lifelines[v.board.turn]} t={t} onUse={(k) => act("lifeline", { kind: k })} />
          )}
          <div className="row-gap">
            {c.stage === "buzz" && <button className="ghost" onClick={() => act("reveal")}>{t.nobodyKnows}</button>}
            {c.question.type === "clues" && c.stage !== "revealed" && <button className="ghost" onClick={() => act("clue")}>{t.nextClue}</button>}
            {c.stage === "answer" && !c.answer && <button className="ghost" onClick={() => act("show")}>{t.showAnswer}</button>}
            {c.stage === "answer" && <button className="primary" onClick={() => act("judge", { correct: true })}>{t.correct}</button>}
            {c.stage === "answer" && <button className="ghost" onClick={() => act("judge", { correct: false })}>{t.wrong}</button>}
            {c.stage === "revealed" && <button className="primary" onClick={() => act("next")}>{t.nextQ}</button>}
          </div>
        </>
      ) : v.board ? <Board v={v} t={t} lang={lang} send={send} /> : null}
      <div className="row-gap">
        {v.round !== "done" && v.round !== "final" && <button className="ghost" onClick={() => act("skipRound")}>{t.nextRound}</button>}
        {v.round === "done" ? <button className="primary" onClick={() => send({ type: "endGame" })}>{t.backToLobby}</button>
          : <button className="ghost" onClick={() => act("end")}>{t.finish}</button>}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- phone (buzzers and wagers only)

export function SeenJeemPhone({ view: v, t, lang, send }: { view: SJPlayerView; t: Strings; lang: Lang; send: Send }) {
  const act = (action: string, payload?: object) => send({ type: "action", action, payload });
  const { team, player, colour } = useNames(v, t);
  const c = v.current;
  const f = v.final;
  const mine = v.me.teamId;

  let body: React.ReactNode = null;
  if (v.me.judge) {
    body = (
      <div className="card stack">
        <p className="muted">{t.judgeSees}</p>
        {c && <p className="big">{tx(c.question.text, lang)}</p>}
        {v.judgeAnswer && <p className="big">✅ <strong>{tx(v.judgeAnswer.text, lang)}</strong></p>}
        {c?.stage === "answer" && (
          <div className="row-gap">
            <button className="primary" onClick={() => act("judge", { correct: true })}>{t.correct}</button>
            <button className="ghost" onClick={() => act("judge", { correct: false })}>{t.wrong}</button>
          </div>
        )}
        {f?.stage === "judge" && f.results?.filter((r) => r.correct === null).map((r) => (
          <div key={r.teamId} className="row-between">
            <span>{team(r.teamId)}</span>
            <span className="row-gap">
              <button className="primary" aria-label={fmt(t.judgeCorrectFor, { name: team(r.teamId) })} onClick={() => act("finalJudge", { teamId: r.teamId, correct: true })}>✅</button>
              <button className="ghost" aria-label={fmt(t.judgeWrongFor, { name: team(r.teamId) })} onClick={() => act("finalJudge", { teamId: r.teamId, correct: false })}>❌</button>
            </span>
          </div>
        ))}
      </div>
    );
  } else if (v.round === "done") {
    body = <Winners v={v} t={t} />;
  } else if (v.round === "final" && f) {
    body = f.stage === "wager" ? <WagerPad v={v} t={t} send={send} />
      : <p className="card big">{f.stage === "answer" ? t.finalSayAnswer : t.waitResults}</p>;
  } else if (c) {
    if (v.canBuzz) {
      body = <button className="buzz" onClick={() => act("buzz")}>{t.buzz}</button>;
    } else if (c.stage === "answer" && c.answering) {
      body = (
        <p className="card big" style={{ color: colour(c.answering.teamId) }}>
          {c.answering.teamId === mine && c.answering.playerId
            ? fmt(t.teammateAnswering, { name: player(c.answering.playerId) })
            : c.answering.playerId ? fmt(t.buzzed, { name: player(c.answering.playerId) }) : fmt(t.answeringNow, { team: team(c.answering.teamId) })}
        </p>
      );
    } else if (c.stage === "buzz" && mine && c.locked.includes(mine)) {
      body = <p className="card big">{t.lockedOut}</p>;
    } else if (c.stage === "revealed") {
      body = <p className="card big">{c.winner ? fmt(t.gotIt, { team: team(c.winner), points: c.value }) : t.nobodyGotIt}</p>;
    }
  } else if (v.board) {
    body = <p className="card big" style={{ color: colour(v.board.turn) }}>{v.board.turn === mine ? t.yourTurnPick : fmt(t.boardTurn, { team: team(v.board.turn) })}</p>;
  }

  return (
    <div className="stack">
      {mine && <p className="big" style={{ margin: 0, color: colour(mine) }}>{team(mine)} · {v.teams.find((x) => x.id === mine)?.score ?? 0}</p>}
      {body}
      <Scoreboard v={v} t={t} />
    </div>
  );
}

function WagerPad({ v, t, send }: { v: SJPlayerView; t: Strings; send: Send }) {
  // a plain stepper, kept in its own component so it survives re-renders
  const amount = Math.min(v.myWager ?? 0, v.maxWager);
  return (
    <div className="card stack">
      <p className="big">{t.wagerPrompt}</p>
      <div className="stepper">
        <span className="stepper-value">{num(amount, t)}</span>
        <div className="stepper-controls">
          <button className="ghost" aria-label={t.wagerDown} disabled={amount <= 0} onClick={() => send({ type: "action", action: "wager", payload: { amount: Math.max(0, amount - 100) } })}>−</button>
          <button className="ghost" aria-label={t.wagerUp} disabled={amount >= v.maxWager} onClick={() => send({ type: "action", action: "wager", payload: { amount: Math.min(v.maxWager, amount + 100) } })}>+</button>
        </div>
      </div>
      <p className="muted">{t.wagerSent}: {v.myWager ?? "—"}</p>
    </div>
  );
}

export interface SJSetupValue { teams: number; quick: boolean; board: boolean; final: boolean; quickCount: number; doubles: number; answerSeconds: number; judgeId: string | null }
export const SJ_DEFAULTS: SJSetupValue = { teams: 2, quick: true, board: true, final: true, quickCount: 10, doubles: 1, answerSeconds: 30, judgeId: null };
