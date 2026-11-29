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
