import { useState } from "react";
import { num } from "./ui";
import type { STRINGS } from "./lib/i18n";
import { PingoHost, type PingoState } from "./pingo-host";

// The category board shared by Answer Right and Board quiz (designs aj-tv, bq-tv, bq-phone): each category is a
// card with a Pingo face and its name, with point pills beside it. A used cell stays as an empty dashed slot.

type Strings = (typeof STRINGS)[keyof typeof STRINGS];
export interface BoardCategory { label: string; cells: { value: number; used: boolean }[] }

const FACES: PingoState[] = ["happy", "cheer", "happy", "cheer", "think", "oops"];
export const faceOf = (i: number): PingoState => FACES[i % FACES.length];

function Pill({ cell, onClick, picked, disabled }: { cell: { value: number; used: boolean }; onClick?: () => void; picked?: boolean; disabled?: boolean }) {
  if (cell.used) return <span className="qb-pill used" aria-hidden="true" />;
  return (
    <button className={`qb-pill ${picked ? "picked" : ""}`} disabled={disabled || !onClick} aria-pressed={picked} onClick={onClick}>{num(cell.value)}</button>
  );
}

// TV: categories in rows of three; the rows given in `sides` go to each side of the card.
export function CategoryBoard({ cats, sides, onPick }: { cats: BoardCategory[]; sides: [number[], number[]]; onPick?: (ci: number, row: number) => void }) {
  const rows = sides[0];   // the rows shown as points under each card (the TV shows every row)
  return (
    <div className="qb-board">
      {cats.map((c, ci) => (
        <div key={ci} className="qb-cat">
          <div className="qb-card">
            <PingoHost state={faceOf(ci)} height={120} />
            <span className="qb-label">{c.label}</span>
          </div>
          <div className="qb-col">
            {rows.map((row) => <Pill key={row} cell={c.cells[row]} onClick={onPick ? () => onPick(ci, row) : undefined} />)}
          </div>
        </div>
      ))}
    </div>
  );
}

// Phone: one row per category, pick a cell, then confirm.
export function CategoryPicker({ cats, t, onConfirm }: { cats: BoardCategory[]; t: Strings; onConfirm: (ci: number, row: number) => void }) {
  const [pick, setPick] = useState<[number, number] | null>(null);
  const picked = pick && !cats[pick[0]]?.cells[pick[1]]?.used ? pick : null;
  return (
    <div className="stack">
      {cats.map((c, ci) => (
        <div key={ci} className="qb-row">
          <span className="qb-chip"><PingoHost state={faceOf(ci)} height={28} />{c.label}</span>
          <div className="qb-row-pills">
            {c.cells.map((cell, row) => (
              <Pill key={row} cell={cell} picked={picked?.[0] === ci && picked?.[1] === row} onClick={() => setPick([ci, row])} />
            ))}
          </div>
        </div>
      ))}
      {picked && <p className="muted small" style={{ margin: 0, textAlign: "center" }}>{t.qbPicked}: {cats[picked[0]].label} · {num(cats[picked[0]].cells[picked[1]].value, t)}</p>}
      <button className="primary" disabled={!picked} onClick={() => picked && onConfirm(picked[0], picked[1])}>{t.qbConfirm}</button>
    </div>
  );
}


// The three lifelines of the team on turn (Run, Call, ×2). A used one is shown struck through and cannot be pressed.
// `only` shows the lifelines that apply at this moment: ×2 before a cell is picked; Run and Call while answering.
export function Lifelines({ ll, t, onUse, only }: {
  ll: { run: boolean; call: boolean; double: boolean } | undefined; t: Strings; onUse: (kind: "run" | "call" | "double") => void;
  only: ("run" | "call" | "double")[];
}) {
  const all: { kind: "run" | "call" | "double"; label: string; hint: string }[] = [
    { kind: "run", label: t.lfRun, hint: t.lfRunHint },
    { kind: "call", label: t.lfCall, hint: t.lfCallHint },
    { kind: "double", label: t.lfDouble, hint: t.lfDoubleHint },
  ];
  const items = all.filter((it) => only.includes(it.kind));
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

