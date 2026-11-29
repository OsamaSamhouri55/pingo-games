import { test, expect } from "@playwright/test";
import { newPlayerContext, openHostRoom, joinAs } from "./helpers.mjs";

// Answer Right (Seen Jeem) quick-fire: a phone buzzes first, the host judges right, the team scores.
test("answer right: the first buzz wins and a right answer scores", async ({ browser }) => {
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

  await host.page.locator('[data-game="seenJeem"]').click();
  await host.page.getByRole("button", { name: "Start game" }).click();

  // Every phone gets the buzzer during the quick-fire round.
  for (const p of phones) await expect(p.page.getByRole("button", { name: "BUZZ!" })).toBeVisible({ timeout: 15000 });
  await phones[0].page.getByRole("button", { name: "BUZZ!" }).click();
  await expect(host.page.getByText("Ali buzzed first")).toBeVisible();

  // The host marks the buzzed answer right: the team gets points on the scoreboard.
  await host.page.getByRole("button", { name: "✅ Right" }).click();
  await expect(host.page.getByText("100", { exact: true }).first()).toBeVisible();

  for (const c of [host, ...phones]) await c.context.close();
});
