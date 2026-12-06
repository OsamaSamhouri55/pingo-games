import type { ReactNode } from "react";
import type { Lang, STRINGS } from "./lib/i18n";
import { useCountdown } from "./ui";
import { PingoHost, type PingoState } from "./pingo-host";

// Shared pieces for game screens (designs: mafia-final-v2, dakheel): phase chip and timer, avatars,
// player rows to choose from, and full-screen Pingo states.

type Strings = (typeof STRINGS)[Lang];


export function TimerChip({ endsAt, t }: { endsAt: number; t: Strings }) {
  const { left, text } = useCountdown(endsAt);
  return <span className="tv-chip">{left > 0 ? text : t.timeUp}</span>;
}

// The phase chip, and the timer when the phase has a deadline.
export function PhaseBar({ chip, endsAt, t }: { chip: string; endsAt?: number | null; t: Strings }) {
  return (
    <div className="row-between">
      {/* The phase is announced when it changes (A11Y-003). The timer beside it is not announced: it would speak every second. */}
      <span className="chip" role="status" aria-live="polite">{chip}</span>
      {endsAt ? <TimerChip endsAt={endsAt} t={t} /> : null}
    </div>
  );
}

// A round avatar with the player's first letter, coloured by their place in the room.
export function Avatar({ name, index }: { name: string; index: number }) {
  return <span className="avatar" style={{ background: `var(--color-team-${(index % 10) + 1})` }} aria-hidden="true">{[...name][0]}</span>;
}

// Players to choose from: full-width rows; the chosen one is outlined in red.
export function PlayerRows({ ids, selected, name, indexOf, onPick }: {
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
export function StateCard({ pose, title, hint, children }: { pose: PingoState; title: string; hint?: string; children?: ReactNode }) {
  return (
    <div className="state-screen">
      <PingoHost state={pose} height={150} />
      <h2>{title}</h2>
      {hint && <p className="muted">{hint}</p>}
      {children}
    </div>
  );
}

