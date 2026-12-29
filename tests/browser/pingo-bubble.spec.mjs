// Pingo's speech bubble is as wide as its words, so his longest greeting with a long name fits in the space reserved
// above him: it never covers the room code tiles in the lobby or the QR code beside a game, and it stays on screen.
import { readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";
import { newPlayerContext, openHostRoom, joinAs } from "./helpers.mjs";

test.setTimeout(180_000);

const LINES = JSON.parse(readFileSync(new URL("../../apps/web/src/pingo-host/bubble/lines.json", import.meta.url), "utf8"));

// Pingo picks a line with Math.random. This value makes him pick the longest greeting in that language.
function longestGreeting(lang) {
  const list = LINES.playerJoined[lang];
  const longest = list.reduce((best, line, i) => (line.length > list[best].length ? i : best), 0);
  return (longest + 0.5) / list.length;
}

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

// Where the bubble sits against the element just above Pingo: the code tiles in the lobby, the QR code in a game.
const fit = (page) =>
  page.evaluate(() => {
    const bubble = document.querySelector(".pingo-bubble");
    const above = bubble.closest(".tv-pingo").previousElementSibling.getBoundingClientRect();
    const box = bubble.getBoundingClientRect();
    return {
      text: bubble.textContent,
      gap: Math.round(box.top - above.bottom),
      left: Math.round(box.left),
      right: Math.round(box.right),
      width: innerWidth,
      sideways: document.documentElement.scrollWidth - innerWidth,
    };
  });

test("Pingo's longest greeting fits above him: clear of the room code and the QR code, and on screen", async ({ browser }) => {
  const host = await newPlayerContext(browser);
  await host.page.emulateMedia({ reducedMotion: "reduce" }); // no pop-in, so the bubble is measured at its full size
  await host.page.addInitScript(() => { window.__pick = 0; Math.random = () => window.__pick; });
  const code = await openHostRoom(host.page);
  const bubble = host.page.locator(".pingo-bubble");
  const guests = [];

  // One greeting per case: Pingo speaks at most once every 3 seconds. The languages alternate, because he never repeats
  // the line he used last.
  const cases = [
    { lang: "en", width: 320, name: "Bartholomew Fitzgerald" },
    { lang: "ar", width: 320, name: "عبدالرحمن الشمري" },
    { lang: "en", width: 1280, name: "Alexandria Montgomery" },
    { lang: "ar", width: 1920, name: "عبداللطيف المطيري" },
  ];
  for (const { lang, width, name } of cases) {
    await host.page.getByRole("button", { name: lang === "ar" ? "العربية" : "English" }).click();
    await host.page.setViewportSize({ width, height: 900 });
    await host.page.evaluate((pick) => { window.__pick = pick; }, longestGreeting(lang));
    guests.push(await guest(browser, code, name));
    await expect(bubble).toContainText([...name].slice(0, 5).join(""));
    const m = await fit(host.page);
    const where = `lobby, ${lang} ${width}, "${m.text}"`;
    expect(m.gap, `${where}: the bubble covers the room code`).toBeGreaterThanOrEqual(0);
    expect(m.left, `${where}: the bubble starts off screen`).toBeGreaterThanOrEqual(0);
    expect(m.right, `${where}: the bubble ends off screen`).toBeLessThanOrEqual(m.width);
    expect(m.sideways, `${where}: sideways scroll`).toBeLessThanOrEqual(0);
    await expect(bubble).toHaveCount(0);
    await host.page.waitForTimeout(1000);
  }

  // Beside a game the room-code card is narrow (220 px at 1280). A player joins mid-game, and Pingo greets them there.
  await host.page.getByRole("button", { name: "English" }).click();
  await host.page.setViewportSize({ width: 1280, height: 900 });
  await host.page.locator('[data-game="wordChain"]').click();
  await host.page.getByRole("button", { name: "Start game" }).click();
  await expect(host.page.locator(".tv-game")).toBeVisible();
  await host.page.waitForTimeout(3200);
  await host.page.evaluate((pick) => { window.__pick = pick; }, longestGreeting("en"));
  guests.push(await guest(browser, code, "Bartholomew Fitzwilliam"));
  await expect(bubble).toContainText("Barth");
  const m = await fit(host.page);
  const where = `game, en 1280, "${m.text}"`;
  expect(m.gap, `${where}: the bubble covers the QR code`).toBeGreaterThanOrEqual(0);
  expect(m.left, `${where}: the bubble starts off screen`).toBeGreaterThanOrEqual(0);
  expect(m.right, `${where}: the bubble ends off screen`).toBeLessThanOrEqual(m.width);

  for (const context of [host.context, ...guests]) await context.close();
});
