// SEC-013 and the owner's consent decision: no event is sent unless the player accepts; a decline sends nothing.
import { beforeEach, describe, expect, it, vi } from "vitest";

const hoisted = vi.hoisted(() => ({ init: vi.fn(), track: vi.fn(), setUserId: vi.fn() }));
vi.mock("@amplitude/analytics-browser", () => ({ init: hoisted.init, track: hoisted.track, setUserId: hoisted.setUserId }));

// The test runs without a browser: a small in-memory localStorage stands in for the real one.
const store = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
  key: () => null,
  length: 0,
} as unknown as Storage;

import { acceptAnalytics, analyticsConsent, declineAnalytics, setupAnalytics, track } from "./analytics";

const settle = () => new Promise((r) => setTimeout(r, 30));

beforeEach(() => {
  store.clear();
  hoisted.init.mockClear();
  hoisted.track.mockClear();
  hoisted.setUserId.mockClear();
});

describe("analytics consent", () => {
  it("sends nothing before the player accepts", async () => {
    setupAnalytics("KEY");
    track("early");
    await settle();
    expect(hoisted.init).not.toHaveBeenCalled();
    expect(hoisted.track).not.toHaveBeenCalled();
  });

  it("after accepting, loads the SDK and sends later events with the autocapture settings", async () => {
    setupAnalytics("KEY");
    track("dropped-before-consent");
    acceptAnalytics();
    expect(analyticsConsent()).toBe("yes");
    track("after");
    await settle();
    expect(hoisted.init).toHaveBeenCalledWith("KEY", expect.objectContaining({ autocapture: expect.objectContaining({ pageViews: true, networkTracking: true, formInteractions: false, elementInteractions: false }) }));
    expect(hoisted.track.mock.calls.map((c) => c[0])).toEqual(["after"]);
  });

  it("a decline sends nothing, even after the page loads", async () => {
    setupAnalytics("KEY");
    declineAnalytics();
    track("nope");
    await settle();
    expect(analyticsConsent()).toBe("no");
    expect(hoisted.init).not.toHaveBeenCalled();
    expect(hoisted.track).not.toHaveBeenCalled();
  });

  it("a player who accepted earlier loads the SDK at startup", async () => {
    // A fresh module, as on a new page load (the earlier tests started the SDK in this one).
    vi.resetModules();
    const fresh = await import("./analytics");
    store.set("pingo.analytics", "yes");
    fresh.setupAnalytics("KEY");
    await settle();
    expect(hoisted.init).toHaveBeenCalledTimes(1);
  });
});

describe("analytics identity", () => {
  it("sends the account ID once the player is signed in, and clears it on sign-out", async () => {
    vi.resetModules();
    store.set("pingo.analytics", "yes");
    const fresh = await import("./analytics");
    fresh.setupAnalytics("KEY");
    fresh.identify("acct-1");
    await settle();
    expect(hoisted.setUserId).toHaveBeenCalledWith("acct-1");
    fresh.identify(undefined);
    expect(hoisted.setUserId).toHaveBeenLastCalledWith(undefined);
  });

  it("applies an ID set before the SDK has loaded", async () => {
    vi.resetModules();
    store.set("pingo.analytics", "yes");
    const fresh = await import("./analytics");
    fresh.setupAnalytics("KEY");
    fresh.identify("acct-2");
    await settle();
    expect(hoisted.setUserId).toHaveBeenCalledWith("acct-2");
  });

  it("sends no identity without consent", async () => {
    vi.resetModules();
    const fresh = await import("./analytics");
    fresh.setupAnalytics("KEY");
    fresh.identify("acct-3");
    await settle();
    expect(hoisted.init).not.toHaveBeenCalled();
    expect(hoisted.setUserId).not.toHaveBeenCalled();
  });
});
