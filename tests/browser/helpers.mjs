import { expect } from "@playwright/test";
// Shared steps for the browser tests. Every player is a separate browser context with its own signed-in test account.
export async function newPlayerContext(browser, lang = "en") {
  const context = await browser.newContext();
  await context.addInitScript((l) => localStorage.setItem("pingo.lang", l), lang);
  // The consent banner would cover the page in every test. The tests decline analytics, so it never appears.
  await context.addInitScript(() => localStorage.setItem("pingo.analytics", "no"));
  const suffix = Math.random().toString(36).slice(2, 10);
  // Each test account registers from its own address, as players on separate networks would. Sign-up is limited
  // to 10 accounts per hour per address (SEC-004), so one shared address would starve the whole suite.
  const octet = () => 1 + Math.floor(Math.random() * 254);
  const res = await context.request.post("/api/auth/register", {
    headers: { "cf-connecting-ip": `10.${octet()}.${octet()}.${octet()}` },
    data: { username: "pw" + suffix, password: "pw-test-pass-1", displayName: "PW " + suffix },
  });
  if (res.status() !== 201) throw new Error(`register failed: ${res.status()}`);
  const page = await context.newPage();
  return { context, page };
}

// The host opens a new room on the big screen and returns its code.
export async function openHostRoom(page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Start a new room" }).click();
  await page.waitForURL(/\/host\/[A-Z2-9]{4}$/);
  return page.url().match(/\/host\/([A-Z2-9]{4})$/)[1];
}

// A phone joins the room with a name.
export async function joinAs(page, code, name) {
  await page.goto(`/join/${code}`);
  await expect(page.getByText("Connected", { exact: true })).toBeVisible();
  await page.getByLabel("Your name").fill(name);
  await page.getByRole("button", { name: "Join" }).click();
}

// Whether a secret word is anywhere in a phone's page body: its text, its attributes or a hidden element. Whole words only,
// because a short Arabic word can sit inside a longer one ("قطة" in "نقطة"), and JavaScript's \b knows only Latin letters.
// The head is left out: it holds the site's own description and FAQ, never game state. `except` names elements the player
// may see that can hold the word, such as the other players' cards.
export async function pageHasWord(page, word, { except } = {}) {
  const html = await page.evaluate((sel) => {
    const body = document.body.cloneNode(true);
    if (sel) for (const e of body.querySelectorAll(sel)) e.remove();
    return body.innerHTML;
  }, except ?? null);
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${escaped}(?![\\p{L}\\p{M}\\p{N}])`, "u").test(html);
}
