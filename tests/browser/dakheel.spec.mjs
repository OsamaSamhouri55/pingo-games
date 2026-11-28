import { test, expect } from "@playwright/test";
import { newPlayerContext, openHostRoom, joinAs } from "./helpers.mjs";

// Al-Dakheel: the spy sees only "you are the spy"; the others vote the spy out; the citizens win.
test("al-dakheel: the others vote out the spy and the citizens win", async ({ browser }) => {
  const host = await newPlayerContext(browser);
  const code = await openHostRoom(host.page);
  const names = ["Ali", "Sara", "Omar", "Lina"];
  const phones = [];
  for (const n of names) {
    const p = await newPlayerContext(browser);
    await joinAs(p.page, code, n);
    phones.push({ ...p, name: n });
  }
  for (const n of names) await expect(host.page.getByText(n, { exact: true }).first()).toBeVisible();

  await host.page.getByRole("tab", { name: "Al-Dakheel" }).click();
  await host.page.getByRole("button", { name: "Start game" }).click();
  await expect(host.page.getByText(/Current turn: .+ is speaking/)).toBeVisible();

  // Each phone opens its card: exactly one is the spy, and the spy never sees the word.
  let spy = null;
  for (const p of phones) {
    await p.page.getByRole("button", { name: "Tap to see your word" }).click();
    if (await p.page.getByText("You are the spy").count()) spy = p;
  }
  expect(spy).not.toBeNull();

  await host.page.getByRole("button", { name: "Start the vote" }).click();
  for (const p of phones.filter((x) => x !== spy)) {
    await p.page.locator(".pick-row", { hasText: spy.name }).click();
    await p.page.getByRole("button", { name: "Vote", exact: true }).click();
  }
  await expect(host.page.getByText("3 of 4 voted")).toBeVisible();
  await host.page.getByRole("button", { name: "Reveal the spy" }).click();
  await expect(host.page.getByText("Citizens win!")).toBeVisible();
  await expect(host.page.getByText(`They eliminated the spy: ${spy.name}`, { exact: false })).toBeVisible();

  for (const c of [host, ...phones]) await c.context.close();
});
