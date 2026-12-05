// Sound effects on the TV only (never on phones). The files are in public/sounds, under the names the events use, so
// they can be swapped later without code changes. Browsers block audio until the page is touched: unlockSound() runs on
// the host's first press. A blocked sound is ignored without an error.
const FILES = { join: "/sounds/join.mp3", correct: "/sounds/correct.mp3", wrong: "/sounds/wrong.mp3", timeup: "/sounds/timeup.mp3",
  tick: "/sounds/tick.mp3", winner: "/sounds/winner.mp3", bored: "/sounds/bored.mp3", night: "/sounds/night.mp3" } as const;
export type SoundName = keyof typeof FILES;
const VOLUME = 0.6;
const KEY = "pingo.sound";

let enabled = typeof localStorage === "undefined" || localStorage.getItem(KEY) !== "off";
const elements: Partial<Record<SoundName, HTMLAudioElement>> = {};
let current: HTMLAudioElement | null = null;
let ticker: number | undefined;

function element(name: SoundName): HTMLAudioElement {
  let a = elements[name];
  if (!a) {
    a = new Audio(FILES[name]);
    a.preload = "auto";
    a.volume = VOLUME;
    elements[name] = a;
  }
  return a;
}

export function isSoundOn(): boolean { return enabled; }

export function setSoundOn(on: boolean): void {
  enabled = on;
  try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* private mode: the choice lasts this visit only */ }
  if (!on) stopAll();
}

// The first touch on the host unlocks audio. A refusal is fine: sounds just stay off until the next touch.
let unlocked = false;
export function unlockSound(): void {
  if (unlocked) return;
  unlocked = true;
  const a = element("tick");
  a.volume = 0;
  a.play().then(() => { a.pause(); a.currentTime = 0; a.volume = VOLUME; }).catch(() => { unlocked = false; a.volume = VOLUME; });
}

// One sound at a time: a new one stops the previous one. Ticks are the exception: they run on their own.
export function playSound(name: SoundName): void {
  if (!enabled) return;
  const a = element(name);
  if (name !== "tick") {
    if (current && current !== a) { current.pause(); current.currentTime = 0; }
    current = a;
  }
  a.currentTime = 0;
  a.play().catch(() => { /* blocked until the host touches the screen */ });
}

// The timer's last five seconds: one tick a second until the timer ends.
export function startTicks(): void {
  if (ticker !== undefined || !enabled) return;
  playSound("tick");
  ticker = window.setInterval(() => playSound("tick"), 1000);
}
export function stopTicks(): void {
  if (ticker !== undefined) { window.clearInterval(ticker); ticker = undefined; }
}

function stopAll(): void {
  stopTicks();
  if (current) { current.pause(); current.currentTime = 0; current = null; }
}
