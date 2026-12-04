// Amplitude analytics, loaded after the first paint so the landing page does not wait for the SDK (PERF-001).
// Events sent before it loads are queued and sent in order. Settings are the ones main.tsx used before: autocapture on,
// session replay at 100% (replay masks text inputs by default).

type Props = Record<string, unknown>;
type Queued = [string, Props | undefined];

let send: ((name: string, props?: Props) => void) | null = null;
let disabled = false;
const queue: Queued[] = [];

export function startAnalytics(key: string | undefined): void {
  if (!key) {
    disabled = true;
    console.error("[amplitude] VITE_AMPLITUDE_API_KEY is not set — no events will be sent");
    return;
  }
  const load = () =>
    import("@amplitude/unified").then(({ initAll, track }) => {
      initAll(key, { serverZone: "US", analytics: { autocapture: true }, sessionReplay: { sampleRate: 1 } });
      send = (name, props) => track(name, props);
      for (const [name, props] of queue.splice(0)) send(name, props);
    });
  if (typeof window !== "undefined" && "requestIdleCallback" in window) window.requestIdleCallback(() => void load());
  else setTimeout(() => void load(), 1);
}

export function track(name: string, props?: Props): void {
  if (disabled) return;
  if (send) send(name, props);
  else queue.push([name, props]);
}
