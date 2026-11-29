import { test, expect } from "@playwright/test";
import { newPlayerContext, openHostRoom, joinAs } from "./helpers.mjs";

// Cipher with 4 phones: only the two spymasters see the key. A board word as a clue is refused (only that
// spymaster is told); a good clue reaches everyone; an operative picks a word and the TV reveals it.
test("cipher: key only for spymasters, clue rule, a guess is revealed", async ({ browser }) => {
  test.setTimeout(120_000);
  const host = await newPlayerContext(browser);
  const code = await openHostRoom(host.page);
  const phones = [];
  for (const n of ["Ali", "Sara", "Omar", "Layla"]) {
    const p = await newPlayerContext(browser);
    await joinAs(p.page, code, n);
    phones.push(p);
  }
  await expect(host.page.getByText("Layla", { exact: true }).first()).toBeVisible();
  await host.page.getByRole("tab", { name: "Cipher" }).click();
  await host.page.getByRole("button", { name: "Start game" }).click();
  await expect(host.page.locator(".cp-word")).toHaveCount(25);

  // Two spymasters see the key; the two operatives and the TV do not.
  const spies = [];
  const operatives = [];
  for (const p of phones) {
    await expect(p.page.locator(".cp-word")).toHaveCount(25);
    (await p.page.getByText(/You're the spymaster/).isVisible() ? spies : operatives).push(p);
  }
  expect(spies.length).toBe(2);
  for (const p of spies) await expect(p.page.locator(".cp-word.key")).toHaveCount(25);
  for (const p of operatives) await expect(p.page.locator(".cp-word.key")).toHaveCount(0);
  await expect(host.page.locator(".cp-word.key")).toHaveCount(0);

  const spy = (await spies[0].page.getByRole("button", { name: "Send clue" }).isVisible()) ? spies[0] : spies[1];
  const otherSpy = spy === spies[0] ? spies[1] : spies[0];
  const boardWord = await host.page.locator(".cp-word").first().textContent();
  await spy.page.getByPlaceholder("Type a one-word clue").fill(boardWord);
  await spy.page.getByRole("button", { name: "Send clue" }).click();
  await expect(spy.page.getByText("Clue rejected")).toBeVisible();
  await expect(otherSpy.page.getByText("Clue rejected")).toHaveCount(0);

  await spy.page.getByRole("button", { name: "New clue" }).click();
  await spy.page.getByPlaceholder("Type a one-word clue").fill("سماوات");
  await spy.page.getByRole("button", { name: "Send clue" }).click();
  await expect(host.page.getByText(/Clue: .*سماوات/)).toBeVisible();

  // The operative on turn has the Guess button.
  let guesser = null;
  for (const p of operatives) if (await p.page.getByRole("button", { name: "End turn" }).isVisible()) guesser = p;
  expect(guesser).not.toBeNull();
  await guesser.page.locator(".cp-word").nth(3).click();
  await guesser.page.getByRole("button", { name: /Guess:/ }).click();
  await expect(host.page.locator(".cp-word.on")).toHaveCount(1);

  for (const c of [host, ...phones]) await c.context.close();
});
