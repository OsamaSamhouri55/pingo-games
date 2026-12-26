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
  const base = css.slice(0, css.indexOf("@container"));
  const wide = css.slice(css.indexOf("@container (min-width: 800px)"), css.indexOf("@container (max-width: 299px)"));

  it("the compact bar is the base, so a browser without container queries (iOS 15) gets a bar that fits a phone", () => {
    expect(base).toMatch(/\.topbar \.session, \.topbar\.has-user \.topbar-theme \{ display: none/);
    expect(base).toMatch(/\.topbar \.account \{ display: block/);
    expect(base).toMatch(/\.topbar-row \{[^}]*flex-wrap: wrap/);
  });

  it("a connection problem gets its own row with its words on a compact bar", () => {
    expect(base).toMatch(/\.topbar \.status\[data-alert\] \{[^}]*flex: 1 0 100%/);
  });

  it("wide bars (the TV, a host laptop) show the account pill, the theme button and the status words", () => {
    expect(wide.length).toBeGreaterThan(0);
    expect(wide).toMatch(/\.topbar \.session \{ display: flex/);
    expect(wide).toMatch(/\.topbar\.has-user \.topbar-theme \{ display: grid/);
    expect(wide).toMatch(/\.topbar \.account \{ display: none/);
    expect(wide).toMatch(/\.status-text \{ position: static/);
  });

  it("the logo goes by the screen's width only in a browser without container queries", () => {
    const at = css.indexOf("@media (max-width: 340px)");
    expect(at).toBeGreaterThan(0);
    expect(css.match(/max-width: 340px/g)).toHaveLength(1);
    expect(css.slice(0, at)).toMatch(/@supports not \(container-type: inline-size\) \{\s*$/);
  });

  it("the account menu does not animate for people who ask for less motion", () => {
    expect(css).toMatch(/prefers-reduced-motion: reduce\)\s*\{\s*\.account-menu\s*\{\s*animation: none/);
  });
});
