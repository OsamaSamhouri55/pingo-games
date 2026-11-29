import { PLAYABLE_CATEGORIES, type BQHostView, type BQPlayerView } from "@pingo/game-board-quiz";
import { SJ_CATEGORIES, type Text } from "@pingo/game-seen-jeem";
import type { Lang, STRINGS } from "./lib/i18n";
import { fmt, useCountdown } from "./ui";
import type { Lifelines as LifelinesState } from "@pingo/game-board-quiz";
import { CategoryBoard, CategoryPicker } from "./quiz-board";

// جاوب بالرقم: a 6 × 6 board (two each of 200 / 400 / 600) and two teams. The host reveals the answer and picks who answered.

type Strings = (typeof STRINGS)[Lang];
type Send = (msg: object) => void;
type View = BQHostView | BQPlayerView;
const COLOURS = ["var(--color-team-1)", "var(--color-team-2)"];
const tx = (x: Text | null | undefined, lang: Lang) => (x ? x[lang] : "");
export const bqPlayableCategories = () => PLAYABLE_CATEGORIES.map((id) => SJ_CATEGORIES.find((c) => c.id === id)!);

// onAdjust (the big screen only): the host corrects a team's score by 100.
function Scoreboard({ v, t, highlight, onAdjust }: { v: View; t: Strings; highlight?: string | null; onAdjust?: (teamId: string, delta: number) => void }) {
  return (
    <div className="scoreboard">
      {v.teams.map((tm) => (
        <div key={tm.id} className={`score-chip ${highlight === tm.id ? "active" : ""}`} style={{ borderColor: COLOURS[tm.colour] }}>
          <span className="score-name" style={{ color: COLOURS[tm.colour] }}>{tm.name}</span>
          {onAdjust ? (
            <span className="qb-score">
              <button className="qb-adj" aria-label={`${t.qbMinus} · ${tm.name}`} onClick={() => onAdjust(tm.id, -100)}>−</button>
              <span className="score-value">{tm.score}</span>
              <button className="qb-adj" aria-label={`${t.qbPlus} · ${tm.name}`} onClick={() => onAdjust(tm.id, 100)}>+</button>
            </span>
          ) : <span className="score-value">{tm.score}</span>}
        </div>
      ))}
    </div>
  );
}

// The board, as on the design: one card per category, its points beside it.
function Grid({ v, lang, onPick }: { v: View; lang: Lang; onPick?: (ci: number, ri: number) => void }) {
  const cats = v.categories.map((c, ci) => ({ label: c[lang], cells: v.cells[ci] }));
  return <CategoryBoard cats={cats} sides={[[0, 1, 2, 3, 4, 5], []]} onPick={onPick && !v.current ? onPick : undefined} />;
}

// The three lifelines of the team on turn (Run, Call, ×2). A used one is shown struck through and cannot be pressed.
export function Lifelines({ ll, t, onUse }: { ll: LifelinesState | undefined; t: Strings; onUse: (kind: "run" | "call" | "double") => void }) {
  const items: { kind: "run" | "call" | "double"; label: string; hint: string }[] = [
    { kind: "run", label: t.lfRun, hint: t.lfRunHint },
    { kind: "call", label: t.lfCall, hint: t.lfCallHint },
    { kind: "double", label: t.lfDouble, hint: t.lfDoubleHint },
  ];
  return (
    <div className="bq-lifelines" role="group" aria-label={t.lfTitle}>
      {items.map((it) => {
        const used = !!ll?.[it.kind];
        return (
          <button key={it.kind} className={`bq-lf ${used ? "used" : ""}`} disabled={used} title={it.hint} aria-label={`${it.label}: ${it.hint}`}
            onClick={() => onUse(it.kind)}>{it.label}</button>
        );
      })}
    </div>
  );
}

function Question({ v, t, lang }: { v: View; t: Strings; lang: Lang }) {
  const c = v.current!;
  const winner = v.teams.find((x) => x.id === c.winner) ?? null;
  return (
    <div className="sj-card stack">
      <div className="row-between muted"><span>{v.categories[c.cell[0]][lang]}</span><span className="sj-value">{c.double ? `${t.lfDoubled} ` : ""}{c.double ? c.value * 2 : c.value}</span></div>
      <p className="sj-question">{tx(c.question.text, lang)}</p>
      {c.question.image && <img className="sj-image" src={c.question.image} alt="" />}
      {c.question.hint && <p className="sj-hint">{tx(c.question.hint, lang)}</p>}
      {c.answer && <p className="big bq-answer">{t.answerWas}: <strong>{tx(c.answer, lang)}</strong></p>}
      <p className="sj-status">
        {c.stage === "revealed"
          ? (winner ? <span style={{ color: COLOURS[winner.colour] }}>{fmt(t.gotIt, { team: winner.name, points: c.value })}</span> : <span>{t.nobodyGotIt}</span>)
          : null}
      </p>
    </div>
  );
}

export function BoardQuizTable({ view: v, t, lang, send }: { view: BQHostView; t: Strings; lang: Lang; send: Send }) {
  const act = (action: string, payload?: object) => send({ type: "action", action, payload });
  const c = v.current;
  return (
    <section className="stack">
      <Scoreboard v={v} t={t} highlight={c?.answering?.teamId ?? v.turn} onAdjust={(teamId, delta) => act("adjust", { teamId, delta })} />
      {v.done ? (
        <div className="sj-card stack">
          <p className="phase-title">🏆 {v.winners.length === 1 ? v.teams.find((x) => x.id === v.winners[0])!.name : t.tie}</p>
        </div>
      ) : c ? (
        <>
          <Question v={v} t={t} lang={lang} />
          {c.stage === "answer" && (
            <div className="row-gap">
              {!c.answer && <button className="ghost" onClick={() => act("show")}>{t.showAnswer}</button>}
            </div>
          )}
          {c.stage === "answer" && !c.winner && <Lifelines ll={v.lifelines[v.turn]} t={t} onUse={(k) => act("lifeline", { kind: k })} />}
          {c.stage === "answer" && (
            <div className="row-gap bq-award">
              {v.teams.map((tm) => (
                <button key={tm.id} className="primary" style={{ borderColor: COLOURS[tm.colour] }} onClick={() => act("award", { teamId: tm.id })}>
                  ✓ {tm.name}
                </button>
              ))}
              <button className="ghost" onClick={() => act("award", { teamId: null })}>{t.bqNobody}</button>
            </div>
          )}
          {c.stage === "revealed" && <div className="row-gap"><button className="primary" onClick={() => act("next")}>{t.nextQ}</button></div>}
        </>
      ) : (
        <>
          <p className="big" style={{ margin: 0, color: COLOURS[v.teams.findIndex((x) => x.id === v.turn)] }}>{fmt(t.bqTurnPick, { team: v.teams.find((x) => x.id === v.turn)!.name })}</p>
          <Grid v={v} lang={lang} onPick={(ci, ri) => act("pick", { category: ci, row: ri })} />
        </>
      )}
      <div className="row-gap">
        {!v.done && <button className="ghost" onClick={() => act("end")}>{t.finish}</button>}
        {v.done && <button className="primary" onClick={() => send({ type: "endGame" })}>{t.backToLobby}</button>}
      </div>
    </section>
  );
}

export function BoardQuizPhone({ view: v, t, lang, send }: { view: BQPlayerView; t: Strings; lang: Lang; send: Send }) {
  const act = (action: string, payload?: object) => send({ type: "action", action, payload });
  const mine = v.me.teamId ? v.teams.find((x) => x.id === v.me.teamId) : null;
  const c = v.current;
  let body: React.ReactNode = null;
  if (v.done) {
    body = <p className="card big">🏆 {v.winners.length === 1 ? v.teams.find((x) => x.id === v.winners[0])!.name : t.tie}</p>;
  } else if (c) {
    body = c.stage === "revealed"
      ? <p className="card big">{c.winner ? fmt(t.gotIt, { team: v.teams.find((x) => x.id === c.winner)!.name, points: c.value }) : t.nobodyGotIt}</p>
      : (
        <div className="stack">
          <p className="card big">{tx(c.question.text, lang)}</p>
          {c.stage === "answer" && v.me.teamId === v.turn && (
            <Lifelines ll={v.lifelines[v.turn]} t={t} onUse={(k) => act("lifeline", { kind: k })} />
          )}
        </div>
      );
  } else if (v.canPick) {
    body = (
      <div className="card stack">
        <p className="big" style={{ margin: 0 }}>{t.bqPhoneYourPick}</p>
        <CategoryPicker cats={v.categories.map((c, ci) => ({ label: c[lang], cells: v.cells[ci] }))} t={t}
          onConfirm={(ci, ri) => act("pick", { category: ci, row: ri })} />
      </div>
    );
  } else {
    body = <p className="card big">{fmt(t.bqTurnPick, { team: v.teams.find((x) => x.id === v.turn)!.name })}</p>;
  }
  return (
    <div className="stack">
      {mine && <p className="big" style={{ margin: 0, color: COLOURS[mine.colour] }}>{mine.name} · {mine.score}</p>}
      {body}
      <Scoreboard v={v} t={t} />
    </div>
  );
}
