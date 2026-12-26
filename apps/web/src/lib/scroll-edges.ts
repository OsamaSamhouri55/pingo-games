import { useEffect, type RefObject } from "react";

// A box that scrolls sideways, such as the Letters board on a phone (A11Y-007). Which physical sides hide content:
// "left", "right", "left right", or null when everything fits. RTL boxes count scrollLeft from 0 down to -max.
export function hiddenSides({ scrollLeft, scrollWidth, clientWidth, rtl }: {
  scrollLeft: number; scrollWidth: number; clientWidth: number; rtl: boolean;
}): string | null {
  const max = scrollWidth - clientWidth;
  if (max < 1) return null;
  const fromLeft = rtl ? max + scrollLeft : scrollLeft;
  return [fromLeft >= 1 && "left", fromLeft <= max - 1 && "right"].filter(Boolean).join(" ") || null;
}

// Keeps data-scroll on the box set to its hidden sides, for the CSS edge fade. It writes the attribute directly, so
// scrolling never re-renders what is inside the box.
export function useScrollEdges(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    const update = () => {
      const sides = hiddenSides({ scrollLeft: el.scrollLeft, scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, rtl });
      if (sides) el.dataset.scroll = sides;
      else delete el.dataset.scroll;
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    resize?.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      resize?.disconnect();
    };
  }, [ref]);
}

// Brings a square that sits under the edge fade fully into view. The board's scroll-padding matches the fade width, so
// "nearest" counts a faded square as out of view and leaves a clear one where it is. Instant for people who ask for less motion.
export function revealSquare(el: HTMLElement): void {
  const reduce = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ block: "nearest", inline: "nearest", behavior: reduce ? "auto" : "smooth" });
}
