import { describe, expect, it } from "vitest";
import { nextGameView, sameOrNext } from "./game-delta";

// PERF-004: a drawing delta adds the new strokes to the ones already on screen; a full view replaces the view.
const stroke = (seq: number) => ({ points: [[0.1, 0.1], [0.2, 0.2]], color: "ink", seq });
describe("nextGameView", () => {
  it("uses the view as it is when there is no delta", () => {
    const view = { game: "letters", board: [1] };
    expect(nextGameView({ game: "letters" }, { type: "game", view })).toEqual(view);
  });

  it("appends a delta to the strokes already on screen", () => {
    const prev = { game: "drawing", strokes: [stroke(1), stroke(2)], endsAt: 1 };
    const next = nextGameView<typeof prev>(prev, {
      type: "game", view: { game: "drawing", strokes: [], endsAt: 2 }, strokeDelta: { after: 2, strokes: [stroke(3)] },
    });
    expect((next as { strokes: { seq: number }[] }).strokes.map((s) => s.seq)).toEqual([1, 2, 3]);
    expect((next as { endsAt: number }).endsAt).toBe(2);
  });

  it("starts from nothing when the screen has no drawing yet and the delta is from zero", () => {
    const next = nextGameView<unknown>(null, {
      type: "game", view: { game: "drawing", strokes: [] }, strokeDelta: { after: 0, strokes: [stroke(1)] },
    });
    expect((next as { strokes: unknown[] }).strokes).toHaveLength(1);
  });
});

// PERF-014: a message with the same content keeps the screen's object, so React skips the re-render.
describe("sameOrNext", () => {
  it("keeps the previous object when the content is the same", () => {
    const prev = { game: "letters", board: [1, 2] };
    expect(sameOrNext(prev, { game: "letters", board: [1, 2] })).toBe(prev);
  });
  it("takes the new object when the content changed", () => {
    const prev = { game: "letters", board: [1, 2] };
    const next = { game: "letters", board: [1, 3] };
    expect(sameOrNext(prev, next)).toBe(next);
  });
  it("takes the new object when there was no previous one", () => {
    const next = { game: "letters" };
    expect(sameOrNext<{ game: string } | null>(null, next)).toBe(next);
  });
});

describe("nextGameView keeps the object for an unchanged full view", () => {
  it("returns the same object for a repeated full view", () => {
    const prev = { game: "letters", board: [1] };
    expect(nextGameView(prev, { type: "game", view: { game: "letters", board: [1] } })).toBe(prev);
  });
  it("returns a new object when the view changed", () => {
    const prev = { game: "letters", board: [1] };
    const next = nextGameView(prev, { type: "game", view: { game: "letters", board: [2] } });
    expect(next).not.toBe(prev);
    expect(next).toEqual({ game: "letters", board: [2] });
  });
});
