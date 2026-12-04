// Amplitude analytics, with the player's consent (ARCH/SEC-013, owner decision 4 Dec 2026: a consent banner before analytics).
// Nothing is sent until the player accepts. A decline sends nothing. The SDK loads after the first paint (PERF-001),
// and events sent while it loads are queued and sent in order.

type Props = Record<string, unknown>;
type Queued = [string, Props | undefined];
export type Consent = "yes" | "no" | null;

const CONSENT_KEY = "pingo.analytics";
let key: string | undefined;
let started = false;
let send: ((name: string, props?: Props) => void) | null = null;
let setUser: ((userId?: string) => void) | null = null;
// The signed-in account's ID (never the username or display name). Sent with every event once known.
let identity: string | undefined;
const queue: Queued[] = [];

export function analyticsConsent(): Consent {
  const v = typeof localStorage !== "undefined" ? localStorage.getItem(CONSENT_KEY) : null;
  return v === "yes" || v === "no" ? v : null;
}

// Called once at startup. Loads the SDK only if the player accepted before.
export function setupAnalytics(projectKey: string | undefined): void {
  key = projectKey;
  if (!key) console.error("[amplitude] VITE_AMPLITUDE_API_KEY is not set — no events will be sent");
  if (analyticsConsent() === "yes") start();
}

export function acceptAnalytics(): void {
  localStorage.setItem(CONSENT_KEY, "yes");
  start();
}

export function declineAnalytics(): void {
  localStorage.setItem(CONSENT_KEY, "no");
  queue.length = 0;
  send = null;
}

function start(): void {
  if (!key || started) return;
  started = true;
  const load = () =>
    import("@amplitude/analytics-browser").then(({ init, track, setUserId }) => {
      // SEC-013: no session replay. Automatic capture: page views, URLs, performance and network requests (URL, status and
      // timing only). Forms, element clicks, file downloads and frustration signals are off: forms can record what people type.
      init(key as string, {
        serverZone: "US",
        autocapture: {
          sessions: true,
          pageViews: true,
          pageUrlEnrichment: true,
          webVitals: true,
          performanceTracking: true,
          networkTracking: true,
          formInteractions: false,
          elementInteractions: false,
          fileDownloads: false,
          frustrationInteractions: false,
        },
      });
      send = (name, props) => track(name, props);
      setUser = setUserId;
      if (identity) setUserId(identity);
      for (const [name, props] of queue.splice(0)) send(name, props);
    });
  if (typeof window !== "undefined" && "requestIdleCallback" in window) window.requestIdleCallback(() => void load());
  else setTimeout(() => void load(), 1);
}

// Sets who is signed in: the account ID after sign-in or on a restored session, no ID after sign-out. If the SDK has
// not loaded yet, the ID is kept and applied when it starts. Nothing is sent without consent.
export function identify(userId?: string): void {
  identity = userId;
  if (setUser) setUser(userId);
}

// Events are dropped unless the player has accepted. Before the SDK loads they are queued.
export function track(name: string, props?: Props): void {
  if (analyticsConsent() !== "yes") return;
  if (send) send(name, props);
  else queue.push([name, props]);
}
