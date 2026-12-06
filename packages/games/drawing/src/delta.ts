// What one socket is sent for a drawing game (PERF-004). A stroke is sent once; later updates send only the strokes
// that socket has not seen. If its last stroke was undone or the canvas was cleared, the whole drawing is sent again.
import type { Stroke } from "./index";

export interface DrawingFrame<V> {
  view: V;
  strokeDelta?: { after: number; strokes: Stroke[] };
  lastSeq: number; // what this socket has now, to keep for the next update
}

const maxSeq = (strokes: Stroke[]) => strokes.reduce((m, s) => Math.max(m, s.seq ?? 0), 0);

export function drawingFrame<V extends { strokes: Stroke[] }>(view: V, lastSeq: number | undefined): DrawingFrame<V> {
  const strokes = view.strokes;
  const last = maxSeq(strokes);
  // Strokes saved before numbering have no seq: always send those in full.
  const numbered = strokes.every((s) => s.seq !== undefined);
  // The socket's last stroke must still be there. Undo pops the newest stroke and clear empties the list, so this
  // catches both. A new stroke can reuse the count but never the number.
  const canDelta = lastSeq !== undefined && numbered && (lastSeq === 0 || strokes.some((s) => s.seq === lastSeq));
  if (!canDelta) return { view, lastSeq: last };
  return {
    view: { ...view, strokes: [] },
    strokeDelta: { after: lastSeq, strokes: strokes.filter((s) => (s.seq ?? 0) > lastSeq) },
    lastSeq: last,
  };
}
