import type { Rng } from "./rng";

// Orders a list for a draw: items the viewer has not seen come first (shuffled), then the seen ones (shuffled).
// Drawing from the front therefore never repeats until the fresh items run out, then starts a new random cycle.
export function unseenFirst<T>(items: readonly T[], key: (item: T) => string, avoid: ReadonlySet<string>, rng: Rng): T[] {
  const fresh = rng.shuffle(items.filter((i) => !avoid.has(key(i))));
  const seen = rng.shuffle(items.filter((i) => avoid.has(key(i))));
  return [...fresh, ...seen];
}
