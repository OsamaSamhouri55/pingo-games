import { test, expect } from "@playwright/test";
import { newPlayerContext, openHostRoom, joinAs } from "./helpers.mjs";

// Answer Right, board round: the team on turn picks a cell, then uses Run on the TV. The cell is skipped and the
// turn passes to the other team, whose Run button is available again.
test("answer right lifelines: Run skips the cell and passes the turn", async ({ browser }) => {
  const host = await newPlayerContext(browser);
  const code = await openHostRoom(host.page);
  const names = ["Ali", "Sara", "Omar", "Lina"];
  const phones = [];
  for (const n of names) {
    const p = await newPlayerContext(browser);
    await joinAs(p.page, code, n);
    phones.push(p);
  }
  for (const n of names) await expect(host.page.getByText(n, { exact: true }).first()).toBeVisible({ timeout: 15000 });

  await host.page.locator('[data-game="seenJeem"]').click();
  await host.page.getByRole("button", { name: "Start game" }).click();
  // skip quick-fire to the board
  await host.page.getByRole("button", { name: "Next round" }).click();
  await expect(host.page.locator(".qb-pill").first()).toBeVisible();

  const turnBefore = await host.page.getByText(/picks a cell/).textContent();
  await host.page.locator(".qb-pill").first().click();
  await expect(host.page.getByRole("button", { name: "Run" })).toBeVisible();
  await host.page.getByRole("button", { name: "Run" }).click();

  // the cell is skipped and the turn has moved to the other team
  await expect(host.page.getByRole("button", { name: "Run" })).toHaveCount(0);
  await expect(host.page.getByText(/picks a cell/)).not.toHaveText(turnBefore);

  for (const c of [host, ...phones]) await c.context.close();
});

// Answer Right, board round: Call locks the team on turn out, so the buzzers open to the others. A phone of the other
// team gets the BUZZ button.
test("answer right lifelines: Call opens the buzzers to the other team", async ({ browser }) => {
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
  for (const n of names) await expect(host.page.getByText(n, { exact: true }).first()).toBeVisible({ timeout: 15000 });
  await host.page.locator('[data-game="seenJeem"]').click();
  await host.page.getByRole("button", { name: "Start game" }).click();
  await host.page.getByRole("button", { name: "Next round" }).click();
  await expect(host.page.locator(".qb-pill").first()).toBeVisible();
  await host.page.locator(".qb-pill").first().click();
  await expect(host.page.getByRole("button", { name: /^Call/ })).toBeVisible();
  await host.page.getByRole("button", { name: /^Call/ }).click();
  await expect(host.page.getByRole("button", { name: /^Call/ })).toBeDisabled();   // used: shown, not pressable
  // at least one phone now has the buzzer (a team that is not locked out)
  let buzzers = 0;
  for (const p of phones) if (await p.page.getByRole("button", { name: "BUZZ!" }).isVisible().catch(() => false)) buzzers++;
  expect(buzzers).toBeGreaterThan(0);
  for (const c of [host, ...phones]) await c.context.close();
});
