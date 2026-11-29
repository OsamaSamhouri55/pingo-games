import { test, expect } from "@playwright/test";
import { newPlayerContext, openHostRoom, joinAs } from "./helpers.mjs";

// Board quiz with 4 phones: six categories, the team on turn picks a cell, then uses Run on the TV. The cell is
// skipped and the turn passes to the other team, which can use its own lifelines.
test("board quiz: pick six categories, a cell, then Run passes the turn", async ({ browser }) => {
  test.setTimeout(120_000);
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

  await host.page.locator('[data-game="boardQuiz"]').click();
  // six categories from the playable list
  const cats = host.page.locator(".bq-tile");
  for (let i = 0; i < 6; i++) await cats.nth(i).click();
  await host.page.getByRole("button", { name: "Start game" }).click();

  await expect(host.page.locator(".qb-pill").first()).toBeVisible();
  const turnBefore = await host.page.getByText(/'s turn to pick/).textContent();
  await host.page.locator(".qb-pill").first().click();
  await expect(host.page.getByRole("button", { name: /^Run/ })).toBeVisible();
  await host.page.getByRole("button", { name: /^Run/ }).click();

  // the question has gone and the turn has moved to the other team
  await expect(host.page.getByRole("button", { name: /^Run/ })).toHaveCount(0);
  await expect(host.page.getByText(/'s turn to pick/)).not.toHaveText(turnBefore);

  for (const c of [host, ...phones]) await c.context.close();
});

// ×2 on the TV: used before the cell is picked; once used it stays disabled for that team for the game.
test("board quiz: ×2 is used before the cell is picked, once", async ({ browser }) => {
  test.setTimeout(120_000);
  const host = await newPlayerContext(browser);
  const code = await openHostRoom(host.page);
  const phones = [];
  for (const n of ["Ali", "Sara", "Omar", "Lina"]) {
    const p = await newPlayerContext(browser);
    await joinAs(p.page, code, n);
    phones.push(p);
  }
  await host.page.locator('[data-game="boardQuiz"]').click();
  const cats = host.page.locator(".bq-tile");
  for (let i = 0; i < 6; i++) await cats.nth(i).click();
  await host.page.getByRole("button", { name: "Start game" }).click();
  await expect(host.page.locator(".qb-pill").first()).toBeVisible();
  // ×2 is used before the cell is picked, and only once
  const dbl = host.page.getByRole("button", { name: /^×2/ });
  await expect(dbl).toBeEnabled();
  await dbl.click();
  await expect(dbl).toBeDisabled();
  await host.page.locator(".qb-pill").first().click();
  await expect(dbl).toHaveCount(0);   // ×2 is only offered before a cell is chosen
  for (const c of [host, ...phones]) await c.context.close();
});

// Board quiz on the phone: the team on turn picks a cell on its phone, then uses Run from that phone.
test("board quiz phone: the team on turn picks a cell and uses Run on its phone", async ({ browser }) => {
  test.setTimeout(120_000);
  const host = await newPlayerContext(browser);
  const code = await openHostRoom(host.page);
  const phones = [];
  for (const n of ["Ali", "Sara", "Omar", "Lina"]) {
    const p = await newPlayerContext(browser);
    await joinAs(p.page, code, n);
    phones.push(p);
  }
  await host.page.locator('[data-game="boardQuiz"]').click();
  const cats = host.page.locator(".bq-tile");
  for (let i = 0; i < 6; i++) await cats.nth(i).click();
  await host.page.getByRole("button", { name: "Start game" }).click();

  // the phone of the team on turn shows the picker
  let picker = null;
  for (let round = 0; round < 30 && !picker; round++) {
    for (const p of phones) if (await p.page.getByText("Pick a number on the board", { exact: false }).first().isVisible().catch(() => false)) picker = p;
    if (!picker) await host.page.waitForTimeout(300);
  }
  expect(picker).not.toBeNull();
  await picker.page.locator(".qb-pill").first().click();
  await picker.page.getByRole("button", { name: "Confirm cell" }).click();
  await expect(picker.page.getByRole("button", { name: /^Run/ })).toBeVisible({ timeout: 10000 });
  await picker.page.getByRole("button", { name: /^Run/ }).click();
  await expect(picker.page.getByRole("button", { name: /^Run/ })).toHaveCount(0);
  for (const c of [host, ...phones]) await c.context.close();
});
