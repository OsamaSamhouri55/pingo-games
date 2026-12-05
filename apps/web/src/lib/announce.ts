// A11Y-003: the phase and result lines of every game screen are read out when they change. One hidden polite live
// region receives the text; the timers are not announced (they are not .phase-title or result lines).
const SELECTOR = ".phase-title, .card.big";

export function startAnnouncer(): void {
  if (typeof document === "undefined" || document.getElementById("announcer")) return;
  const region = document.createElement("div");
  region.id = "announcer";
  region.setAttribute("role", "status");
  region.setAttribute("aria-live", "polite");
  region.className = "sr-only";
  document.body.appendChild(region);
  let timer: number | undefined;
  const say = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      const line = Array.from(document.querySelectorAll(SELECTOR)).map((el) => el.textContent?.trim() ?? "").filter(Boolean).pop() ?? "";
      if (line && line !== region.textContent) region.textContent = line;
    }, 150);
  };
  new MutationObserver(say).observe(document.body, { childList: true, subtree: true, characterData: true });
}
