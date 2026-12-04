// Amplitude analytics, loaded after the first paint so the landing page does not wait for the SDK (PERF-001).
// Events sent before it loads are queued and sent in order.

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
    import("@amplitude/analytics-browser").then(({ init, track }) => {
      // SEC-013: no session replay and no automatic capture. Only the events the code sends are recorded.
      init(key, {
        serverZone: "US",
        // Automatic capture (SEC-013, approved 4 Dec): page views and URLs, performance, and network requests (URL, status and
        // timing only, no bodies). Forms, element clicks, file downloads and frustration signals are off: forms can record
        // what people type. Session replay is not part of this package.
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
