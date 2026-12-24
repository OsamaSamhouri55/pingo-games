import { describe, expect, it } from "vitest";
import { act as actImpl, setup as setupImpl, type DrawState } from "./index";
import { drawingFrame } from "./delta";
import { createRng } from "@pingo/engine";
// Local wrappers (ARCH-018): the tests keep their positional calls; the package takes one object.
type SetupArgs = Parameters<typeof setupImpl>[0];
const setup = (players: SetupArgs["players"], config: SetupArgs["config"], rng: SetupArgs["rng"], now: SetupArgs["now"], avoid?: SetupArgs["avoid"]) => setupImpl({ players, config, rng, now, avoid });
type ActArgs = Parameters<typeof actImpl>[0];
const act = (state: ActArgs["state"], actor: ActArgs["actorId"], isHost: ActArgs["isHost"], action: ActArgs["action"], payload: ActArgs["payload"], ctx: Omit<ActArgs, "state" | "actorId" | "isHost" | "action" | "payload">) => actImpl({ state, actorId: actor, isHost, action, payload, ...ctx });

// PERF-004: a stroke should reach phones as the new stroke, not the whole drawing again.
const players = [{ id: "a", name: "A" }, { id: "b", name: "B" }, { id: "c", name: "C" }];
function startedAt(now: number): DrawState {
  const r = setup(players, { rounds: 1, seconds: 60, hint: true }, createRng(7), now);
  if (!r.ok) throw new Error("setup");
  return r.state;
}
const started = () => startedAt(0);
const drawer = (s: DrawState) => s.order[s.turnIndex];
const stroke = (s: DrawState, pts: [number, number][]) =>
  act(s, drawer(s), false, "stroke", { points: pts, color: "ink" }, { now: 1000 })!;
const seqs = (strokes: { seq?: number }[]) => strokes.map((x) => x.seq);

describe("drawing stroke storage (PERF-004)", () => {
  it("rounds points to four decimals and numbers each stroke", () => {
    let s = started();
    s = stroke(s, [[0.123456789, 0.987654321], [0.5, 0.25]]);
    s = stroke(s, [[0.1, 0.2], [0.3, 0.4]]);
    expect(s.strokes[0].points[0]).toEqual([0.1235, 0.9877]);
    expect(seqs(s.strokes)).toEqual([1, 2]);
  });
});

describe("drawing frames (PERF-004)", () => {
  it("sends the whole drawing when the socket has no record yet", () => {
    let s = started();
    s = stroke(s, [[0.1, 0.1], [0.2, 0.2]]);
    const f = drawingFrame({ strokes: s.strokes }, undefined);
    expect(f.strokeDelta).toBeUndefined();
    expect(f.view.strokes).toHaveLength(1);
    expect(f.lastSeq).toBe(1);
  });

  it("sends only the new stroke when the socket already has the earlier ones", () => {
    let s = started();
    s = stroke(s, [[0.1, 0.1], [0.2, 0.2]]);
    const first = drawingFrame({ strokes: s.strokes }, undefined);
    s = stroke(s, [[0.3, 0.3], [0.4, 0.4]]);
    const next = drawingFrame({ strokes: s.strokes }, first.lastSeq);
    expect(next.strokeDelta!.after).toBe(1);
    expect(next.strokeDelta!.strokes.map((x) => x.seq)).toEqual([2]);
    expect(next.view.strokes).toEqual([]);
    expect(next.lastSeq).toBe(2);
  });

  it("sends the whole drawing after an undo, even if a new stroke makes the count match again", () => {
    let s = started();
    s = stroke(s, [[0.1, 0.1], [0.2, 0.2]]);
    s = stroke(s, [[0.3, 0.3], [0.4, 0.4]]);
    const sent = drawingFrame({ strokes: s.strokes }, undefined);
    s = act(s, drawer(s), false, "undo", {}, { now: 1000 })!;
    s = stroke(s, [[0.5, 0.5], [0.6, 0.6]]);
    expect(s.strokes).toHaveLength(2);
    const f = drawingFrame({ strokes: s.strokes }, sent.lastSeq);
    expect(f.strokeDelta).toBeUndefined();
    expect(f.view.strokes.map((x) => x.seq)).toEqual([1, 3]);
  });

  it("sends the whole (empty) drawing after a clear", () => {
    let s = started();
    s = stroke(s, [[0.1, 0.1], [0.2, 0.2]]);
    const sent = drawingFrame({ strokes: s.strokes }, undefined);
    s = act(s, drawer(s), false, "clear", {}, { now: 1000 })!;
    const f = drawingFrame({ strokes: s.strokes }, sent.lastSeq);
    expect(f.strokeDelta).toBeUndefined();
    expect(f.view.strokes).toEqual([]);
    expect(f.lastSeq).toBe(0);
  });

  it("an empty drawing with nothing new sends an empty delta", () => {
    const s = started();
    const f = drawingFrame({ strokes: s.strokes }, 0);
    expect(f.strokeDelta).toEqual({ after: 0, strokes: [] });
  });
});

describe("stroke numbers across games (PERF-004)", () => {
  it("numbers from the game's start time, so a number from an earlier game never matches", () => {
    const first = startedAt(1_000);
    const second = startedAt(9_000_000);
    const a = stroke(first, [[0.1, 0.1], [0.2, 0.2]]);
    const b = stroke(second, [[0.1, 0.1], [0.2, 0.2]]);
    expect(a.strokes[0].seq).not.toBe(b.strokes[0].seq);
    // a socket that saw game one's stroke gets the whole of game two, not a delta
    const f = drawingFrame({ strokes: b.strokes }, a.strokes[0].seq);
    expect(f.strokeDelta).toBeUndefined();
  });
});
