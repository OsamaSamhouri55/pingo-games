// How the phone reached the join page, and how long the page was open before the join (usage events).
// Both stay on the phone until the join is sent. The first-open time lives in sessionStorage for this tab only.

export type JoinVia = "qr" | "code" | "link";

// The QR code adds ?via=qr, the in-app code entry adds ?via=code, and a plain link has no marker.
export function joinViaFrom(search: string): JoinVia {
  const v = new URLSearchParams(search).get("via");
  return v === "qr" || v === "code" ? v : "link";
}

type Store = Pick<Storage, "getItem" | "setItem">;
const keyFor = (code: string) => `pingo.joinOpened.${code}`;
// The server accepts at most 24 hours (see the join message in packages/shared).
const MAX_SINCE_OPEN_MS = 86_400_000;

// Keeps the first open time: a reload of the same page does not reset it.
export function markJoinOpened(store: Store, code: string, now: number): void {
  if (store.getItem(keyFor(code)) === null) store.setItem(keyFor(code), String(now));
}

// Milliseconds since the page first opened, or undefined when unknown or not usable.
export function sinceJoinOpened(store: Store, code: string, now: number): number | undefined {
  const raw = store.getItem(keyFor(code));
  if (raw === null) return undefined;
  const ms = now - Number(raw);
  if (!Number.isFinite(ms) || ms < 0) return undefined;
  return Math.min(Math.round(ms), MAX_SINCE_OPEN_MS);
}
