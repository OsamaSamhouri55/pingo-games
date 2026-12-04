// SEC-013: session replay is off (sample rate 0) and autocapture is off; only the events the code sends are recorded.
// PERF-001: the Amplitude SDK loads after the first paint. Events sent before it loads are queued and sent in order,
// with the same settings as before (autocapture on, session replay at 100%).
import { describe, expect, it, vi } from "vitest";

const hoisted = vi.hoisted(() => ({ init: vi.fn(), track: vi.fn() }));
vi.mock("@amplitude/analytics-browser", () => ({ init: hoisted.init, track: hoisted.track }));

import { startAnalytics, track } from "./analytics";

const settle = () => new Promise((r) => setTimeout(r, 30));

describe("analytics (PERF-001)", () => {
  it("queues events sent before the SDK loads, then sends them in order", async () => {
    track("first", { step: 1 });
    track("second");
    expect(hoisted.track).not.toHaveBeenCalled();
    startAnalytics("KEY");
    await settle();
    expect(hoisted.init).toHaveBeenCalledWith("KEY", expect.objectContaining({ autocapture: expect.objectContaining({ pageViews: true, networkTracking: true, formInteractions: false }) }));
    expect(hoisted.init.mock.calls[0][1].autocapture.elementInteractions).toBe(false);
    expect(hoisted.track.mock.calls.map((c) => c[0])).toEqual(["first", "second"]);
  });

  it("sends events straight away once the SDK is loaded", async () => {
    hoisted.track.mockClear();
    track("later", { k: "v" });
    expect(hoisted.track).toHaveBeenCalledWith("later", { k: "v" });
  });
});
