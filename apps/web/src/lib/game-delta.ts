// The view a screen shows after a game or room message (PERF-004). A drawing delta carries only the new strokes, so they
// are added to the strokes already on screen. A message without a delta carries the whole view.

// The part of a "game" or "room" message that carries the view.
export interface GameFrame {
  type?: string;
  view: unknown;
  strokeDelta?: { after: number; strokes: unknown[] };
}

// Keeps the previous object when the new one has the same content, so React skips re-rendering the game tree (PERF-014).
// Each room message rebuilds the view, and most messages (a timer tick, a player's ready tap) change nothing the screen shows.
export function sameOrNext<T>(prev: T, next: T): T {
  return prev !== null && next !== null && JSON.stringify(prev) === JSON.stringify(next) ? prev : next;
}

export function nextGameView<T>(prev: T, msg: GameFrame): T {
  const next = buildGameView(prev, msg);
  // A delta with strokes always changes the drawing, so it skips the comparison: stringifying a long drawing costs more than it saves.
  if (msg.strokeDelta && msg.strokeDelta.strokes.length > 0) return next;
  return sameOrNext(prev, next);
}

function buildGameView<T>(prev: T, msg: GameFrame): T {
  if (!msg.strokeDelta) return (msg.view ?? null) as T;
  const p = prev as { game?: string; strokes?: { seq?: number }[] } | null;
  const have = p?.game === "drawing" && Array.isArray(p.strokes) ? p.strokes : [];
  const last = have.length ? (have[have.length - 1].seq ?? 0) : 0;
  if (last !== msg.strokeDelta.after) console.warn("[drawing] stroke delta does not follow the strokes on screen");
  return { ...(msg.view as object), strokes: [...have, ...(msg.strokeDelta.strokes as object[])] } as T;
}
