import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { STRINGS } from "./lib/i18n";
import { SessionContext, TopBar } from "./screens/chrome";
import type { Status } from "./lib/room-socket";

// The theme button reads the saved theme when it renders; the tests run without a browser.
beforeAll(() => {
  (globalThis as { localStorage?: unknown }).localStorage = { getItem: () => "light", setItem: () => {}, removeItem: () => {} };
});

const NAME = "Bartholomew Fitzgerald";
const render = (lang: "en" | "ar", status?: Status, signedIn = true) =>
  renderToStaticMarkup(
    <SessionContext.Provider value={{ user: signedIn ? { displayName: NAME } : null, signOut: () => {} }}>
      <TopBar t={STRINGS[lang]} toggle={() => {}} status={status} />
    </SessionContext.Provider>,
  );

describe("top bar markup", () => {
  it("has an account button named for the signed-in player, closed at first", () => {
    const html = render("en", "open");
    expect(html).toMatch(/<button[^>]*class="[^"]*account-btn[^"]*"[^>]*aria-expanded="false"/);
    expect(html).toContain(`aria-label="Signed in as ${NAME}"`);
  });

  it("isolates the name's direction inside the sentence, so an Arabic name reads right in English and back", () => {
    expect(render("en", "open")).toContain(`<bdi>${NAME}</bdi>`);
    expect(render("ar", "open")).toContain(`<bdi>${NAME}</bdi>`);
  });

  it("keeps the connection words in a live region", () => {
    expect(render("en", "open")).toMatch(/role="status"[^>]*>Connected</);
  });

  it("out of date: says so and offers a Reload button, at once", () => {
    const html = render("en", "outdated");
    expect(html).toContain(STRINGS.en.reloadToUpdate);
    expect(html).toMatch(/<button[^>]*status-reload[^>]*>Reload</);
    expect(html).toMatch(/class="status"[^>]*data-alert=""/);
  });

  it("a connection that is still being made is not flagged straight away", () => {
    expect(render("en", "connecting")).not.toContain("data-alert");
  });

  it("has the head-only mark for the narrowest bars, named like the logo", () => {
    expect(render("en")).toMatch(/class="brand-mark"[\s\S]*alt="Pingo"/);
    expect(render("ar")).toMatch(/class="brand-mark"[\s\S]*alt="بينجو"/);
  });

  it("signed out: no account button, the theme button stays", () => {
    const html = render("en", undefined, false);
    expect(html).not.toContain("account-btn");
    expect(html).toContain(`aria-label="${STRINGS.en.themeToggle}"`);
  });
});

describe("top bar stylesheet", () => {
  const css = readFileSync(new URL("./styles/topbar.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const firstQuery = css.indexOf("@container");
  const outside = css.slice(0, firstQuery);
  const compact = css.slice(css.indexOf("@container (max-width: 799px)"));

  it("wide bars (the TV, a host laptop) show the status words and the name: nothing hides them outside the compact query", () => {
    expect(firstQuery).toBeGreaterThan(0);
    expect(outside).not.toMatch(/(status-text|session-name)[^{]*\{[^}]*clip:/);
  });

  it("compact bars swap the account pill and the theme button for the account menu button", () => {
    expect(compact).toMatch(/\.topbar \.session[^{]*\{[^}]*display: none/);
    expect(compact).toMatch(/\.topbar\.has-user \.topbar-theme[^{]*\{[^}]*display: none/);
    expect(compact).toMatch(/\.topbar \.account[^{]*\{[^}]*display: block/);
  });

  it("compact bars give a connection problem its own row, with its words", () => {
    expect(compact).toMatch(/\.topbar \.status\[data-alert\][^{]*\{[^}]*flex: 1 0 100%/);
  });

  it("the account menu does not animate for people who ask for less motion", () => {
    expect(css).toMatch(/prefers-reduced-motion: reduce\)\s*\{\s*\.account-menu\s*\{\s*animation: none/);
  });
});
