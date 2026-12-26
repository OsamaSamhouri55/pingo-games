// Amplitude analytics, with the player's consent (ARCH/SEC-013, owner decision 4 Dec 2026: a consent banner before analytics).
// Nothing is sent until the player accepts. A decline sends nothing. The SDK loads after the first paint (PERF-001),
// and events sent while it loads are queued and sent in order. A returning player's SDK loads on their first tap or key press.

type Props = Record<string, unknown>;
type Queued = [string, Props | undefined];
export type Consent = "yes" | "no" | null;

const CONSENT_KEY = "pingo.analytics";
let key: string | undefined;
let started = false;
let send: ((name: string, props?: Props) => void) | null = null;
// The signed-in player: the account ID (sent as the user ID) and the display name (a user property). Never the username.
export type Player = { id: string; displayName: string };
let applyIdentity: ((player?: Player) => void) | null = null;
let identity: Player | undefined;
const queue: Queued[] = [];

export function analyticsConsent(): Consent {
  const v = typeof localStorage !== "undefined" ? localStorage.getItem(CONSENT_KEY) : null;
  return v === "yes" || v === "no" ? v : null;
}

// Called once at startup. A player who accepted before gets the SDK on their first interaction (PERF-020).
export function setupAnalytics(projectKey: string | undefined): void {
  key = projectKey;
  if (!key) console.error("[amplitude] VITE_AMPLITUDE_API_KEY is not set — no events will be sent");
  if (analyticsConsent() === "yes") start(false);
}

// Accepting is itself an interaction, so the SDK loads now.
export function acceptAnalytics(): void {
  localStorage.setItem(CONSENT_KEY, "yes");
  start(true);
}

export function declineAnalytics(): void {
  localStorage.setItem(CONSENT_KEY, "no");
  queue.length = 0;
  send = null;
}

// The first tap, click or key press after start. Until then the SDK is not requested, so it adds nothing to the first load.
const FIRST_INTERACTION = ["pointerdown", "keydown", "touchstart"] as const;
function whenFirstInteraction(run: () => void): void {
  if (typeof window === "undefined") return;
  let fired = false;
  const go = () => {
    if (fired) return;
    fired = true;
    for (const e of FIRST_INTERACTION) window.removeEventListener(e, go, true);
    run();
  };
  for (const e of FIRST_INTERACTION) window.addEventListener(e, go, { capture: true, passive: true });
}

// OPS-030: a room code is a join credential. It is in page addresses (/join/CODE, /host/CODE), in the page title on
// those screens, and in request URLs (/api/rooms/CODE, /api/ws/CODE). Every event passes through withoutRoomCodes
// before it is sent, and each code becomes "[code]". The server's error log uses the same pattern (server index.ts).
const ROOM_IN_PATH = /\/(ws|rooms|join|host)\/[A-Za-z0-9]{4}(?=[/?#&]|$)/g;

function scrub(value: unknown, code: RegExp | null): unknown {
  if (typeof value === "string") {
    const out = value.replace(ROOM_IN_PATH, "/$1/[code]");
    return code ? out.replace(code, "[code]") : out;
  }
  if (Array.isArray(value)) return value.map((v) => scrub(v, code));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, scrub(v, code)]));
  return value;
}

// `path` is the current page path. On a room screen the code is also removed where it stands alone, as in the title.
export function withoutRoomCodes<E extends { event_properties?: object }>(event: E, path: string): E {
  if (!event.event_properties) return event;
  const room = path.match(/^\/(?:host|join)\/([A-Za-z0-9]{4})$/);
  const code = room ? new RegExp(`\\b${room[1].toUpperCase()}\\b`, "g") : null;
  return { ...event, event_properties: scrub(event.event_properties, code) } as E;
}

// `now` is true when the player has just accepted, which is itself an interaction.
function start(now: boolean): void {
  if (!key || started) return;
  started = true;
  const load = () =>
    import("@amplitude/analytics-browser").then(({ add, init, track, setUserId, Identify, identify: setUserProperties }) => {
      // Added before init, so the first page view passes through it too.
      add({
        name: "pingo-room-code-filter",
        type: "enrichment",
        execute: async (event) => withoutRoomCodes(event, typeof location !== "undefined" ? location.pathname : ""),
      });
      // SEC-013: no session replay. Automatic capture: page views, URLs, performance and network requests (URL, status and
      // timing only), and clicks on buttons and links (the text of the element clicked, never what is typed).
      // Forms, file downloads and frustration signals are off: forms can record what people type.
      init(key as string, {
        serverZone: "US",
        autocapture: {
          sessions: true,
          pageViews: true,
          // OPS-030: page URLs carry room codes (/join/CODE), which are join credentials. URL enrichment stays off, and
          // the room-code filter above removes the codes from the page views, clicks and requests that are sent.
          pageUrlEnrichment: false,
          webVitals: true,
          performanceTracking: true,
          networkTracking: true,
          formInteractions: false,
          elementInteractions: true,
          fileDownloads: false,
          frustrationInteractions: false,
        },
      });
      send = (name, props) => track(name, props);
      applyIdentity = (player) => {
        setUserId(player?.id);
        if (!player) return;
        const who = new Identify();
        who.set("display_name", player.displayName);
        setUserProperties(who);
      };
      if (identity) applyIdentity(identity);
      for (const [name, props] of queue.splice(0)) send(name, props);
    });
  if (now) void load();
  else whenFirstInteraction(() => void load());
}

// Sets who is signed in: the player after sign-in or on a restored session, nobody after sign-out. If the SDK has
// not loaded yet, the player is kept and applied when it starts. Nothing is sent without consent.
export function identify(player?: Player): void {
  identity = player;
  if (applyIdentity) applyIdentity(player);
}

// Events are dropped unless the player has accepted. Before the SDK loads they are queued.
export function track(name: string, props?: Props): void {
  if (analyticsConsent() !== "yes") return;
  if (send) send(name, props);
  else queue.push([name, props]);
}
