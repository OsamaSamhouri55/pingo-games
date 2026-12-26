// The TV lobby in a narrow window: a host on a phone, or a small laptop window. Nothing scrolls sideways, even with a
// long unbroken name, a long Arabic name or Pingo's speech bubble showing, and every button is at least 48 px tall.
import { test, expect } from "@playwright/test";
import { newPlayerContext, openHostRoom, joinAs } from "./helpers.mjs";

const NAMES = ["WWWWWWWWWWWWWWWWWWWW", "عبدالرحمن الشمري", "😀 Party Animal 🎉", "Jo"];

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
    const buttons = [...document.querySelectorAll("main button")].filter((b) => !b.closest("details") && b.getBoundingClientRect().width > 0);
    const label = (b) => b.getAttribute("aria-label") || b.textContent.trim();
    return {
      sideways: document.documentElement.scrollWidth - innerWidth,
      short: buttons.filter((b) => b.getBoundingClientRect().height < 47.5).map((b) => `${label(b)} ${Math.round(b.getBoundingClientRect().height)}px`),
      offscreen: buttons.filter((b) => b.getBoundingClientRect().left < 0 || b.getBoundingClientRect().right > innerWidth).map(label),
    };
  });

test("TV lobby in a narrow window: no sideways scroll with long names or Pingo's bubble, and 48 px buttons", async ({ browser }) => {
  const host = await newPlayerContext(browser);
  const code = await openHostRoom(host.page);
  const guests = [];
  for (const name of NAMES.slice(0, 3)) guests.push(await guest(browser, code, name));
  await expect(host.page.locator(".tv-player")).toHaveCount(3);
  const bubble = host.page.locator(".pingo-bubble");

  for (const lang of ["en", "ar"]) {
    if (lang === "ar") await host.page.getByRole("button", { name: "العربية" }).click();
    for (const width of [320, 390]) {
      await host.page.setViewportSize({ width, height: 800 });
      await expect(bubble).toHaveCount(0);
      const m = await layout(host.page);
      expect(m.sideways, `${lang} ${width}: sideways scroll`).toBeLessThanOrEqual(0);
      expect(m.short, `${lang} ${width}: buttons under 48 px`).toEqual([]);
      expect(m.offscreen, `${lang} ${width}: buttons off screen`).toEqual([]);
    }
  }

  // Pingo greets the next player in a speech bubble (at most one every 3 seconds); it must not push the page sideways.
  await host.page.waitForTimeout(3200);
  guests.push(await guest(browser, code, NAMES[3]));
  await expect(bubble).toBeVisible();
  expect((await layout(host.page)).sideways, "320 with the bubble: sideways scroll").toBeLessThanOrEqual(0);

  for (const context of [host.context, ...guests]) await context.close();
});
