// SEC-013 and the owner's consent decision: no event is sent unless the player accepts; a decline sends nothing.
import { beforeEach, describe, expect, it, vi } from "vitest";

const hoisted = vi.hoisted(() => ({ init: vi.fn(), track: vi.fn(), setUserId: vi.fn(), setUserProperties: vi.fn(), add: vi.fn() }));
// A stand-in for the SDK's Identify class: records the properties set, set once and unset on it.
class FakeIdentify {
  props: Record<string, unknown> = {};
  once: Record<string, unknown> = {};
  unsets: string[] = [];
  set(key: string, value: unknown) { this.props[key] = value; return this; }
  setOnce(key: string, value: unknown) { this.once[key] = value; return this; }
  unset(key: string) { this.unsets.push(key); return this; }
}
vi.mock("@amplitude/analytics-browser", () => ({
  init: hoisted.init, track: hoisted.track, setUserId: hoisted.setUserId, Identify: FakeIdentify, identify: hoisted.setUserProperties,
  add: hoisted.add,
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
  hoisted.add.mockClear();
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

// Where the player arrived from: the campaign tags in the landing address and the referring site. The SDK starts after
// consent and the first tap, when the player may be on another page, so the arrival is read at startup and handed over.
describe("arrival (UTM tracking)", () => {
  const landing = (search: string, referrer = "", host = "pingoapp.me") => ({ search, referrer, host });
  const campaigns = () => hoisted.setUserProperties.mock.calls.map((c) => c[0] as FakeIdentify);

  it("turns off the SDK's own attribution, which would read the address too late", async () => {
    vi.resetModules();
    store.set("pingo.analytics", "yes");
    const fresh = await import("./analytics");
    fresh.setupAnalytics("KEY");
    interact();
    await settle();
    expect(hoisted.init).toHaveBeenCalledWith("KEY", expect.objectContaining({ autocapture: expect.objectContaining({ attribution: false }) }));
  });

  it("sends the landing tags and the referring domain once the SDK starts", async () => {
    vi.resetModules();
    store.set("pingo.analytics", "yes");
    const fresh = await import("./analytics");
    fresh.setupAnalytics("KEY", landing("?utm_source=whatsapp&utm_campaign=eid&room=ABCD", "https://l.instagram.com/x/y?ref=abc"));
    interact();
    await settle();
    expect(campaigns()).toHaveLength(1);
    const [c] = campaigns();
    expect(c.props).toEqual({ utm_source: "whatsapp", utm_campaign: "eid", referring_domain: "l.instagram.com" });
    expect(c.once).toEqual({ initial_utm_source: "whatsapp", initial_utm_campaign: "eid", initial_referring_domain: "l.instagram.com" });
    // An older campaign's other tags must not linger.
    expect(c.unsets).toEqual(["utm_medium", "utm_term", "utm_content"]);
    // Only the referrer's domain is sent, and nothing but the campaign tags is taken from the address.
    expect(JSON.stringify(c)).not.toMatch(/ref=abc|\/x\/y|ABCD/);
  });

  it("keeps the arrival in memory until the player accepts, and sends nothing before", async () => {
    vi.resetModules();
    const fresh = await import("./analytics");
    fresh.setupAnalytics("KEY", landing("?utm_source=qr"));
    await settle();
    expect(hoisted.init).not.toHaveBeenCalled();
    expect(campaigns()).toHaveLength(0);
    expect([...store.keys()]).toEqual([]);
    fresh.acceptAnalytics();
    await settle();
    expect(campaigns()[0]?.props).toEqual({ utm_source: "qr" });
  });

  it("sends nothing for a direct visit or a link from this site", async () => {
    for (const visit of [landing(""), landing("", "https://www.pingoapp.me/join/ABCD"), landing("", "https://pingoapp.me/")]) {
      vi.resetModules();
      hoisted.setUserProperties.mockClear();
      store.set("pingo.analytics", "yes");
      const fresh = await import("./analytics");
      fresh.setupAnalytics("KEY", visit);
      interact();
      await settle();
      expect(campaigns()).toHaveLength(0);
    }
  });

  // Both landing buttons load a new page (/start, /join). The page after carries the landing address as its referrer.
  it("on the page after the landing, takes the tags from this site's referrer, and only the tags", async () => {
    const { arrivalFrom } = await import("./analytics");
    expect(arrivalFrom(landing("", "https://pingoapp.me/?utm_source=whatsapp&utm_campaign=eid"))).toEqual({ utm_source: "whatsapp", utm_campaign: "eid" });
    expect(arrivalFrom(landing("", "https://www.pingoapp.me/en?utm_medium=qr"))).toEqual({ utm_medium: "qr" });
    // The address the player is on wins over the referrer.
    expect(arrivalFrom(landing("?utm_source=tv", "https://pingoapp.me/?utm_source=whatsapp"))).toEqual({ utm_source: "tv" });
    // Another site's query is never read.
    expect(arrivalFrom(landing("", "https://example.com/?utm_source=theirs"))).toEqual({ referring_domain: "example.com" });
  });

  it("trims tag values, caps them at 200 characters and ignores empty ones", async () => {
    const { arrivalFrom } = await import("./analytics");
    const long = "x".repeat(250);
    expect(arrivalFrom(landing(`?utm_source=%20tv%20&utm_medium=&utm_content=${long}`))).toEqual({ utm_source: "tv", utm_content: "x".repeat(200) });
    expect(arrivalFrom(landing("", "not an address"))).toEqual({});
  });

  // The SDK's page-view plugin adds the full referring address to every page view, whatever the attribution setting.
  it("drops the full referrer from every event and keeps only its domain", async () => {
    vi.resetModules();
    store.set("pingo.analytics", "yes");
    const fresh = await import("./analytics");
    fresh.setupAnalytics("KEY");
    interact();
    await settle();
    const plugin = hoisted.add.mock.calls[0][0] as { execute: (e: unknown) => Promise<{ event_properties: Record<string, unknown> }> };
    const pageView = { event_type: "[Amplitude] Page Viewed", event_properties: { referrer: "https://l.instagram.com/some/path?x=1", referring_domain: "l.instagram.com", utm_source: "whatsapp" } };
    const sent = await plugin.execute(pageView);
    expect(sent.event_properties).toEqual({ referring_domain: "l.instagram.com", utm_source: "whatsapp" });
  });

  it("the privacy page names the campaign tags and the referring domain, in Arabic and English", async () => {
    const { readFileSync } = await import("node:fs");
    const { fileURLToPath } = await import("node:url");
    const page = readFileSync(fileURLToPath(new URL("../privacy.tsx", import.meta.url)), "utf8");
    expect(page).toContain("ومصدر زيارتك (وسوم الحملة في الرابط الذي فتحته، مثل utm_source");
    expect(page).toContain("where you came from (the campaign tags in the link you opened, such as utm_source");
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

  // Page views, web vitals, clicks and network requests still carry the address and the page title, which hold the
  // room code on /join/CODE and /host/CODE, and the room check request is /api/rooms/CODE.
  it("every event passes through a room-code filter that is added before the SDK starts", async () => {
    vi.resetModules();
    store.set("pingo.analytics", "yes");
    const fresh = await import("./analytics");
    fresh.setupAnalytics("KEY");
    interact();
    await settle();
    expect(hoisted.add).toHaveBeenCalledTimes(1);
    const plugin = hoisted.add.mock.calls[0][0] as { type: string; execute: (e: unknown) => Promise<unknown> };
    expect(plugin.type).toBe("enrichment");
    expect(hoisted.add.mock.invocationCallOrder[0]).toBeLessThan(hoisted.init.mock.invocationCallOrder[0]);
    const event = { event_type: "[Amplitude] Network Request", event_properties: { "[Amplitude] URL": "https://pingoapp.me/api/rooms/WXYZ" } };
    expect(JSON.stringify(await plugin.execute(event))).not.toContain("WXYZ");
  });

  it("removes the room code from page addresses, paths, titles and request URLs", async () => {
    const { withoutRoomCodes } = await import("./analytics");
    const pageView = {
      event_type: "[Amplitude] Page Viewed",
      event_properties: {
        "[Amplitude] Page Location": "https://pingoapp.me/join/ABCD?via=code",
        "[Amplitude] Page Path": "/join/ABCD",
        "[Amplitude] Page URL": "https://pingoapp.me/join/ABCD",
        "[Amplitude] Page Title": "Pingo · ABCD",
        "[Amplitude] Main Thread Block Script URLs": ["https://pingoapp.me/join/ABCD#x"],
      },
    };
    const clean = withoutRoomCodes(pageView, "/join/ABCD");
    expect(JSON.stringify(clean)).not.toContain("ABCD");
    expect(clean.event_properties["[Amplitude] Page Path"]).toBe("/join/[code]");
    expect(clean.event_properties["[Amplitude] Page Location"]).toBe("https://pingoapp.me/join/[code]?via=code");
    expect(clean.event_properties["[Amplitude] Page Title"]).toBe("Pingo · [code]");

    const host = withoutRoomCodes({ event_properties: { "[Amplitude] Page Path": "/host/QRST", "[Amplitude] URL": "wss://pingoapp.me/api/ws/QRST" } }, "/host/QRST");
    expect(JSON.stringify(host)).not.toContain("QRST");
    // The room check runs on /join, before the address holds the code.
    const check = withoutRoomCodes({ event_properties: { "[Amplitude] URL": "https://pingoapp.me/api/rooms/WXYZ" } }, "/join");
    expect(check.event_properties["[Amplitude] URL"]).toBe("https://pingoapp.me/api/rooms/[code]");
  });

  it("leaves addresses and text without a room code as they are", async () => {
    const { withoutRoomCodes } = await import("./analytics");
    const props = { "[Amplitude] Page Path": "/join", "[Amplitude] Page Title": "Join a room · Pingo", "[Amplitude] Element Text": "Start a new room", count: 3 };
    expect(withoutRoomCodes({ event_properties: props }, "/join").event_properties).toEqual(props);
    expect(withoutRoomCodes({ event_properties: { "[Amplitude] Page Path": "/privacy" } }, "/privacy").event_properties["[Amplitude] Page Path"]).toBe("/privacy");
  });
});
