// The TV lobby in a narrow window: a host on a phone, or a small laptop window. Nothing scrolls sideways, even with a
// long unbroken name, a long Arabic name or Pingo's speech bubble showing, and every control is at least 48 px tall.
// The same holds for every game's settings, which the host opens from the lobby.
import { test, expect } from "@playwright/test";
import { newPlayerContext, openHostRoom, joinAs } from "./helpers.mjs";

test.setTimeout(120_000);

const NAMES = ["WWWWWWWWWWWWWWWWWWWW", "عبدالرحمن الشمري", "😀 Party Animal 🎉"];

// A phone that scanned the QR code: no account, English, analytics declined.
async function guest(browser, code, name) {
  const context = await browser.newContext();
  await context.addInitScript(() => {
    localStorage.setItem("pingo.analytics", "no");
    localStorage.setItem("pingo.lang", "en");
  });
  await joinAs(await context.newPage(), code, name);
  return context;
}

// The developer panel (a <details>) is left out: it never ships.
const layout = (page) =>
  page.evaluate(() => {
    const controls = [...document.querySelectorAll("main button, main input, main select")].filter((b) => !b.closest("details") && b.getBoundingClientRect().width > 0);
    const label = (b) => b.getAttribute("aria-label") || b.textContent.trim();
    return {
      sideways: document.documentElement.scrollWidth - innerWidth,
      short: controls.filter((b) => b.getBoundingClientRect().height < 47.5).map((b) => `${label(b)} ${Math.round(b.getBoundingClientRect().height)}px`),
      offscreen: controls.filter((b) => b.getBoundingClientRect().left < 0 || b.getBoundingClientRect().right > innerWidth).map(label),
    };
  });

const expectFits = (m, where) => {
  expect(m.sideways, `${where}: sideways scroll`).toBeLessThanOrEqual(0);
  expect(m.short, `${where}: controls under 48 px`).toEqual([]);
  expect(m.offscreen, `${where}: controls off screen`).toEqual([]);
};

test("TV lobby and every game's settings in a narrow window: no sideways scroll, and 48 px controls", async ({ browser }) => {
  const host = await newPlayerContext(browser);
  // Pingo picks his line at random. Pinned here, his first greeting is "Hey {name}!", so it carries the long name.
  await host.page.addInitScript(() => { Math.random = () => 0; });
  const code = await openHostRoom(host.page);
  await host.page.setViewportSize({ width: 320, height: 800 });
  const bubble = host.page.locator(".pingo-bubble");

  const guests = [await guest(browser, code, NAMES[0])];
  await expect(bubble).toContainText("WWWW");
  expect((await layout(host.page)).sideways, "320 with Pingo greeting the long name: sideways scroll").toBeLessThanOrEqual(0);
  const box = await bubble.boundingBox();
  expect(box.x, "the bubble starts on screen").toBeGreaterThanOrEqual(0);
  expect(box.x + box.width, "the bubble ends on screen").toBeLessThanOrEqual(320);

  for (const name of NAMES.slice(1)) guests.push(await guest(browser, code, name));
  await expect(host.page.locator(".tv-player")).toHaveCount(3);
  const games = await host.page.locator("[data-game]").evaluateAll((cards) => cards.map((c) => c.dataset.game));
  expect(games.length).toBeGreaterThan(0);

  for (const lang of ["en", "ar"]) {
    if (lang === "ar") await host.page.getByRole("button", { name: "العربية" }).click();
    for (const width of [320, 390]) {
      await host.page.setViewportSize({ width, height: 800 });
      await expect(bubble).toHaveCount(0);
      expectFits(await layout(host.page), `${lang} ${width}`);
    }

    // Each game's settings, opened from the lobby. The judge choice lists the players, so the long name is in it.
    await host.page.setViewportSize({ width: 320, height: 800 });
    const change = host.page.getByRole("button", { name: lang === "ar" ? "غيّر اللعبة" : "Change game" });
    for (const id of games) {
      await host.page.locator(`[data-game="${id}"]`).click();
      await expect(change).toBeVisible();
      expectFits(await layout(host.page), `${lang} 320, ${id} settings`);
      await change.click();
    }
  }

  for (const context of [host.context, ...guests]) await context.close();
});
