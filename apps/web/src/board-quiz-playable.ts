// The board quiz playable list, for the setup screen. Loads the board quiz package on demand (PERF-002).
import { useEffect, useState } from "react";
import { SJ_CATEGORIES } from "@pingo/game-seen-jeem/categories";

// The playable list is worked out from the question bank, which is large. It loads when the setup screen opens (PERF-002).
export type PlayableCategory = (typeof SJ_CATEGORIES)[number];
export function usePlayableCategories(enabled: boolean): PlayableCategory[] {
  const [list, setList] = useState<PlayableCategory[]>([]);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    import("@pingo/game-board-quiz").then((m) => {
      if (live) setList(m.PLAYABLE_CATEGORIES.map((id) => SJ_CATEGORIES.find((c) => c.id === id)!));
    });
    return () => { live = false; };
  }, [enabled]);
  return list;
}
