// SEC-013 and the owner's consent decision: no event is sent unless the player accepts; a decline sends nothing.
import { beforeEach, describe, expect, it, vi } from "vitest";

const hoisted = vi.hoisted(() => ({ init: vi.fn(), track: vi.fn(), setUserId: vi.fn(), setUserProperties: vi.fn() }));
// A stand-in for the SDK's Identify class: records the properties set on it.
class FakeIdentify {
  props: Record<string, unknown> = {};
  set(key: string, value: unknown) { this.props[key] = value; return this; }
}
vi.mock("@amplitude/analytics-browser", () => ({
  init: hoisted.init, track: hoisted.track, setUserId: hoisted.setUserId, Identify: FakeIdentify, identify: hoisted.setUserProperties,
}));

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

// The SDK waits for the player's first interaction (PERF-020), so the tests need a window to receive one.
const win = new EventTarget();
(globalThis as unknown as { window: EventTarget }).window = win;
const interact = () => win.dispatchEvent(new Event("pointerdown"));

import { acceptAnalytics, analyticsConsent, declineAnalytics, setupAnalytics, track } from "./analytics";

const settle = () => new Promise((r) => setTimeout(r, 30));

beforeEach(() => {
  store.clear();
  hoisted.init.mockClear();
  hoisted.track.mockClear();
  hoisted.setUserId.mockClear();
  hoisted.setUserProperties.mockClear();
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
    expect(hoisted.init).toHaveBeenCalledWith("KEY", expect.objectContaining({ autocapture: expect.objectContaining({ pageViews: true, networkTracking: true, formInteractions: false, elementInteractions: true }) }));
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

  it("a returning player who accepted loads the SDK on the first interaction, not at startup (PERF-020)", async () => {
    // A fresh module, as on a new page load (the earlier tests started the SDK in this one).
    vi.resetModules();
    const fresh = await import("./analytics");
    store.set("pingo.analytics", "yes");
    fresh.setupAnalytics("KEY");
    await settle();
    expect(hoisted.init).not.toHaveBeenCalled();
    interact();
    await settle();
    expect(hoisted.init).toHaveBeenCalledTimes(1);
    interact();
    await settle();
    expect(hoisted.init).toHaveBeenCalledTimes(1);
  });
});

describe("analytics identity", () => {
  it("sends the account ID and display name once the player is signed in, and clears them on sign-out", async () => {
    vi.resetModules();
    store.set("pingo.analytics", "yes");
    const fresh = await import("./analytics");
    fresh.setupAnalytics("KEY");
    fresh.identify({ id: "acct-1", displayName: "Ali" });
    interact();
    await settle();
    expect(hoisted.setUserId).toHaveBeenCalledWith("acct-1");
    expect(hoisted.setUserProperties).toHaveBeenLastCalledWith(expect.objectContaining({ props: { display_name: "Ali" } }));
    fresh.identify(undefined);
    expect(hoisted.setUserId).toHaveBeenLastCalledWith(undefined);
  });

  it("applies a player set before the SDK has loaded", async () => {
    vi.resetModules();
    store.set("pingo.analytics", "yes");
    const fresh = await import("./analytics");
    fresh.setupAnalytics("KEY");
    fresh.identify({ id: "acct-2", displayName: "Sara" });
    interact();
    await settle();
    expect(hoisted.setUserId).toHaveBeenCalledWith("acct-2");
  });

  it("sends no identity without consent", async () => {
    vi.resetModules();
    const fresh = await import("./analytics");
    fresh.setupAnalytics("KEY");
    fresh.identify({ id: "acct-3", displayName: "Omar" });
    await settle();
    expect(hoisted.init).not.toHaveBeenCalled();
    expect(hoisted.setUserId).not.toHaveBeenCalled();
  });
});

// OPS-030: page URLs carry room codes (join credentials), so autocapture must not send them.
describe("page URLs are not sent (OPS-030)", () => {
  it("the SDK config turns off page URL enrichment", async () => {
    const { readFileSync } = await import("node:fs");
    const { fileURLToPath } = await import("node:url");
    const src = readFileSync(fileURLToPath(new URL("./analytics.ts", import.meta.url)), "utf8");
    expect(src).toMatch(/pageUrlEnrichment: false/);
    expect(src).not.toMatch(/pageUrlEnrichment: true/);
  });
});
