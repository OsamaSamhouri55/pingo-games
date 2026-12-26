import { useEffect, useRef, useState } from "react";
import type { LettersHostView, LettersPlayerView } from "@pingo/game-letters";
import type { STRINGS } from "./lib/i18n";
import { PhaseBar, StateCard } from "./game-ui";
import { fmt, useCountdown, num, countOf } from "./ui";
import { revealSquare, useScrollEdges } from "./lib/scroll-edges";

// حروف (word tiles), design: letters. A rack of seven letters; tap a letter, then the square to place it, then play.
// Phone screens: your turn, sent, word not accepted, checking, bingo. TV: the board with the last play lit, scores.

type Strings = (typeof STRINGS)[keyof typeof STRINGS];
type Send = (msg: object) => void;
const SIZE = 15;
const BINGO_BONUS = 10; // the engine's BINGO; not imported so the dictionary stays out of the web bundle

// A11Y-007: each square has a name (row, column and letter or empty); cells are at least 26 px and the board scrolls sideways.
// On a phone the side that hides squares fades out (data-scroll, set by useScrollEdges), so the board reads as going on.
// A tapped square near a faded edge slides fully into view, so the tile just placed is never left half faded.
function Grid({ board, pending, last, onTap, t }: {
  board: (string | null)[][]; pending?: Map<string, string>; last?: Set<string>; onTap?: (r: number, c: number) => void; t: Strings;
}) {
  const box = useRef<HTMLDivElement>(null);
  useScrollEdges(box);
  return (
    <div ref={box} className="lt-grid" style={{ gridTemplateColumns: `repeat(${SIZE}, minmax(26px, 1fr))` }} dir="rtl">
      {board.flatMap((row, r) => row.map((cell, c) => {
        const key = `${r},${c}`;
        const shown = cell ?? pending?.get(key) ?? null;
        const cls = ["lt-cell", cell && "taken", pending?.has(key) && "pending", last?.has(key) && "last", r === 7 && c === 7 && "centre"].filter(Boolean).join(" ");
        const name = `${fmt(t.ltCellName, { r: r + 1, c: c + 1 })}: ${shown ?? t.ltCellEmpty}`;
        return <button key={key} className={cls} aria-label={name} disabled={!onTap || !!cell} onClick={(e) => { onTap?.(r, c); revealSquare(e.currentTarget); }}>{shown ?? ""}</button>;
      }))}
    </div>
  );
}

function Tile({ ch, pts, on, disabled, onClick }: { ch: string; pts?: number; on?: boolean; disabled?: boolean; onClick?: () => void }) {
  return (
    <button className={`lt-tile ${on ? "picked" : ""}`} disabled={disabled} aria-pressed={on} onClick={onClick}>
      <span>{ch}</span>{pts !== undefined && ch && <span className="lt-pts">{pts}</span>}
    </button>
  );
}

function Scores({ v, highlight }: { v: LettersHostView | LettersPlayerView; highlight?: boolean }) {
  return (
    <div className="stack">
      {[...v.players].sort((a, b) => b.score - a.score).map((p) => (
        <div key={p.id} className={`card-row ${highlight && p.turn ? "correct" : ""}`}>
          <span className="name">{p.name}</span><strong>{num(p.score)}</strong>
        </div>
      ))}
    </div>
  );
}

// Arabic words inside an English sentence: isolate them so the sentence keeps its order.
const iso = (w: string) => `\u2068${w}\u2069`;
const winnerNames = (v: LettersHostView | LettersPlayerView) => v.winners.map((w) => v.players.find((p) => p.id === w)?.name ?? "").join(" · ");

export function LettersTable({ view: v, t, send }: { view: LettersHostView; t: Strings; send: Send }) {
  const { left } = useCountdown(v.endsAt);
  // When the turn's time runs out, the big screen reports it once; the server checks the clock and passes the turn.
  const sentFor = useRef(0);
  useEffect(() => {
    if (!v.done && v.endsAt > 0 && left <= 0 && sentFor.current !== v.endsAt) {
      sentFor.current = v.endsAt;
      send({ type: "action", action: "timeout" });
    }
  });
  const current = v.players.find((p) => p.turn);
  const lastMove = v.lastMoves[v.lastMoves.length - 1];
  const last = new Set(v.lastCells.map(([r, c]) => `${r},${c}`));
  return (
    <section className="stack mafia-tv">
      <div className="row-between">
        <span className="chip" role="status" aria-live="polite">{v.done ? t.ltOver : fmt(t.ltChipTurn, { name: current?.name ?? "" })}</span>
        {lastMove && <span className="chip chip-accent">{fmt(t.ltLastPlay, { word: iso(lastMove.words[0]), n: lastMove.points })}</span>}
      </div>
      {v.done && <h2 className="tv-headline">🏆 {fmt(t.ltWins, { name: winnerNames(v) })}</h2>}
      <div className="lt-tv">
        <Grid board={v.board} last={last} t={t} />
        <div className="stack">
          {!v.done && v.endsAt > 0 && <PhaseBar chip={fmt(t.ltBag, { n: v.bagLeft })} endsAt={v.endsAt} t={t} />}
          <Scores v={v} highlight />
          {lastMove && <p className="muted">{fmt(t.ltWords, { words: iso(lastMove.words.join("، ")) })}</p>}
        </div>
      </div>
      {v.done && <div className="row-gap"><button className="primary" onClick={() => send({ type: "endGame" })}>{t.backToLobby}</button></div>}
    </section>
  );
}

export function LettersPhone({ view: v, t, send }: { view: LettersPlayerView; t: Strings; send: Send }) {
  const [picked, setPicked] = useState<number | null>(null);
  const [pending, setPending] = useState<{ row: number; col: number; ch: string; rackIndex: number }[]>([]);
  const [swap, setSwap] = useState<number[] | null>(null);        // exchange mode: the rack places chosen
  const [checking, setChecking] = useState(false);
  const [editing, setEditing] = useState(false);                  // "Edit" on the refused-word screen
  const [seenMoves, setSeenMoves] = useState(v.moveCount);         // moves already acknowledged (no "Sent" on reconnect)

  // A reply came back (a move, or a refusal): stop showing "checking".
  useEffect(() => { setChecking(false); }, [v]);
  // If the server refused the play outright (not a dictionary word but a bad placement), don't wait forever.
  useEffect(() => {
    if (!checking) return;
    const id = setTimeout(() => setChecking(false), 4000);
    return () => clearTimeout(id);
  }, [checking]);
  // A new rack (after a play or exchange) makes old picks meaningless.
  const rackKey = v.me.rack.join("");
  useEffect(() => { setPending([]); setPicked(null); setSwap(null); }, [rackKey, v.me.isMyTurn]);

  if (v.done) return <StateCard pose="wave" title={`🏆 ${fmt(t.ltWins, { name: winnerNames(v) })}`}><Scores v={v} /></StateCard>;

  const pts = (ch: string) => v.tilePoints[ch] ?? 0;
  const myScore = v.players.find((p) => p.id === v.me.id)?.score ?? 0;
  const current = v.players.find((p) => p.turn);
  const mine = v.lastMoves[v.lastMoves.length - 1];
  const continueBtn = <button className="ghost" onClick={() => setSeenMoves(v.moveCount)}>{t.ltContinue}</button>;

  // Just played: bingo or "sent", until the player taps Continue.
  if (v.moveCount > seenMoves && mine?.playerId === v.me.id) {
    if (mine.bingo) {
      return <StateCard pose="wave" title={t.ltBingo} hint={fmt(t.ltBingoHint, { n: BINGO_BONUS })}>{continueBtn}</StateCard>;
    }
    return (
      <div className="stack">
        <PhaseBar chip={t.ltSentChip} t={t} />
        <h2 className="phone-title">{fmt(t.ltYouPlayed, { word: iso(mine.words[0]) })}</h2>
        <p className="muted" style={{ margin: 0, textAlign: "center" }}>{fmt(t.ltSentHint, { pts: countOf(t.plural.point, mine.points), name: current?.name ?? "" })}</p>
        <Scores v={v} />
        {continueBtn}
      </div>
    );
  }
  if (checking && v.dictionary) return <StateCard pose="think" title={t.ltChecking} hint={t.ltCheckingHint} />;

  const pass = () => send({ type: "action", action: "pass" });
  if (v.me.rejected && !editing) {
    return (
      <div className="stack">
        <PhaseBar chip={t.ltNotWordChip} endsAt={v.endsAt} t={t} />
        <h2 className="phone-title">{t.ltNotAccepted}</h2>
        <p className="muted" style={{ margin: 0, textAlign: "center" }}>{t.ltNotAcceptedHint}</p>
        <p className="lt-word bad" dir="rtl">{v.me.rejected.join("، ")}</p>
        <div className="row-gap two">
          <button className="ghost" onClick={() => setEditing(true)}>{t.ltEdit}</button>
          <button className="primary" onClick={pass}>{t.ltPass}</button>
        </div>
      </div>
    );
  }

  const used = new Set(pending.map((p) => p.rackIndex));
  const map = new Map(pending.map((p) => [`${p.row},${p.col}`, p.ch]));
  const tapSquare = (r: number, c: number) => {
    if (picked === null) return;
    setPending([...pending, { row: r, col: c, ch: v.me.rack[picked], rackIndex: picked }]);
    setPicked(null);
  };
  // the tiles in board order, so the player can read the word they are making
  const word = [...pending].sort((a, b) => a.row - b.row || a.col - b.col).map((p) => p.ch).join("");
  const play = () => {
    send({ type: "action", action: "play", payload: { placements: pending.map((p) => ({ row: p.row, col: p.col, ch: p.ch })) } });
    setChecking(true);
    setEditing(false);
  };
  const tapTile = (i: number) => {
    if (swap) setSwap(swap.includes(i) ? swap.filter((x) => x !== i) : [...swap, i]);
    else setPicked(picked === i ? null : i);
  };

  const my = v.me.isMyTurn;
  return (
    <div className="stack">
      <PhaseBar chip={my ? t.ltChipYourTurn : fmt(t.ltChipTurn, { name: current?.name ?? "" })} endsAt={v.endsAt || null} t={t} />
      <p className="muted small" style={{ margin: 0, textAlign: "center" }}>{fmt(t.ltYourScore, { n: myScore })}</p>
      <Grid board={v.board} pending={map} last={new Set(v.lastCells.map(([r, c]) => `${r},${c}`))} onTap={my && !swap ? tapSquare : undefined} t={t} />
      <div className="lt-rack" role="group" aria-label={t.ltRack}>
        {v.me.rack.map((ch, i) => (
          <Tile key={i} ch={used.has(i) ? "" : ch} pts={pts(ch)} on={swap ? swap.includes(i) : picked === i}
            disabled={!my || used.has(i)} onClick={() => tapTile(i)} />
        ))}
      </div>
      {!my && <p className="muted small" style={{ margin: 0, textAlign: "center" }}>{t.ltWaiting}</p>}
      {my && swap && (
        <>
          <p className="muted small" style={{ margin: 0, textAlign: "center" }}>{t.ltExchangePick}</p>
          <div className="row-gap two">
            <button className="ghost" onClick={() => setSwap(null)}>{t.ltCancel}</button>
            <button className="primary" disabled={swap.length === 0}
              onClick={() => send({ type: "action", action: "exchange", payload: { letters: swap.map((i) => v.me.rack[i]) } })}>
              {fmt(t.ltExchangeN, { n: swap.length })}
            </button>
          </div>
        </>
      )}
      {my && !swap && (
        <>
          {word ? <p className="lt-word" dir="rtl">{word}</p> : <p className="muted small" style={{ margin: 0, textAlign: "center" }}>{t.ltTapHint}</p>}
          <p className="muted small" style={{ margin: 0, textAlign: "center" }}>{v.dictionary ? t.ltRule : t.ltRuleFree}</p>
          <div className="row-gap two">
            <button className="ghost" onClick={pass}>{t.ltPass}</button>
            {pending.length > 0
              ? <button className="ghost" onClick={() => setPending([])}>{t.ltClear}</button>
              : <button className="ghost" disabled={!v.me.canExchange} onClick={() => { setSwap([]); setPicked(null); }}>{t.ltExchange}</button>}
          </div>
          <button className="primary" disabled={pending.length === 0} onClick={play}>{t.ltSubmit}</button>
        </>
      )}
    </div>
  );
}
