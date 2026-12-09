import { test, expect } from "@playwright/test";
import { newPlayerContext, openHostRoom, joinAs } from "./helpers.mjs";

// Charades: one player acts the word on their phone; only the actor sees it; the host marks it got and the team scores.
test("charades: only the actor sees the word, and a right guess scores the team", async ({ browser }) => {
  const host = await newPlayerContext(browser);
  const code = await openHostRoom(host.page);
  const names = ["Ali", "Sara", "Omar", "Lina"];
  const phones = [];
  for (const n of names) {
    const p = await newPlayerContext(browser);
    await joinAs(p.page, code, n);
    phones.push(p);
  }
  for (const n of names) await expect(host.page.getByText(n, { exact: true }).first()).toBeVisible();

  await host.page.locator('[data-game="charades"]').click();
  await host.page.getByRole("button", { name: "Start game" }).click();
  // The game screen has its own "Start game" for the first turn; wait for it before clicking.
  await host.page.locator(".phase").getByRole("button", { name: "Start game" }).click();
  await expect(host.page.getByText(/is acting/).first()).toBeVisible({ timeout: 15000 });
  // Public text on every page (the title, the description, the landing copy) can contain a word from the list: "phone",
  // "key", "apple". So the leak check counts new matches only, against this snapshot taken as the turn starts.
  const stripped = async () => (await host.page.content()).replace(/<style[\s\S]*?<\/style>/gi, "").replace(/<script[\s\S]*?<\/script>/gi, "");
  const htmlBefore = await stripped();

  // Only the actor sees the "act this word out" card on their phone.
  const actingLabel = "Act this word out without speaking";
  const actors = [];
  for (const p of phones) {
    const isActor = await p.page.getByText(actingLabel).waitFor({ timeout: 5000 }).then(() => true, () => false);
    if (isActor) actors.push(p);
  }
  expect(actors.length).toBe(1);
  const actor = actors[0];
  const word = (await actor.page.locator(".word-card strong").textContent()).trim();
  expect(word.length).toBeGreaterThan(0);
  // The TV page source must not contain the word as a whole word (hidden DOM and attributes included).
  // Whole-word match only: a plain substring check failed on "car" inside class="card".
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const wholeWord = new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "gu");
  const countWord = (html) => (html.match(wholeWord) ?? []).length;
  const hostHtml = await stripped();
  // On failure, the message shows the HTML around the last match, so a new leak can be traced to its element.
  // Style and script text is not what a viewer sees: a CSS class such as .key would match the word key.
  const extra = countWord(hostHtml) - countWord(htmlBefore);
  let context = null;
  if (extra > 0) {
    const at = [...hostHtml.matchAll(wholeWord)].at(-1).index;
    context = hostHtml.slice(Math.max(0, at - 200), at + 200);
  }
  expect(context, `secret word "${word}" appeared in the host page during the turn`).toBeNull();

  // The host marks the word as guessed: the acting team scores.
  await host.page.getByRole("button", { name: "✅ Got it" }).click();
  await expect(host.page.locator(".score-chip .score-value", { hasText: /^1$/ }).first()).toBeVisible();

  for (const c of [host, ...phones]) await c.context.close();
});
