import { test, expect } from "@playwright/test";
import { newPlayerContext, openHostRoom, joinAs } from "./helpers.mjs";

// A finished game is saved to the history of every signed-in player, and shows on their home screen.
test("a finished game appears in the saved games list of a player", async ({ browser }) => {
  const host = await newPlayerContext(browser);
  const code = await openHostRoom(host.page);
  const names = ["Ali", "Sara", "Omar"];
  const phones = [];
  for (const n of names) {
    const p = await newPlayerContext(browser);
    await joinAs(p.page, code, n);
    phones.push(p);
  }
  for (const n of names) await expect(host.page.getByText(n, { exact: true }).first()).toBeVisible();

  await host.page.locator('[data-game="charades"]').click();
  await host.page.getByRole("button", { name: "Start game" }).click();
  await host.page.waitForTimeout(800);

  // Finish the game early from the big screen: it is saved.
  await host.page.getByRole("button", { name: "Final scores" }).click();

  // A player opens home: the finished game is listed with its date.
  const player = phones[0];
  await player.page.goto("/");
  await expect(player.page.getByText("My saved games")).toBeVisible();
  const row = player.page.locator(".saved-row", { hasText: "Charades" });
  await expect(row).toHaveCount(1, { timeout: 15000 });
  await expect(row.locator("span.muted")).not.toBeEmpty();

  // Opening the row shows the final standings: the two teams, ranked.
  await row.click();
  await expect(player.page.locator(".saved-detail .card-row")).toHaveCount(2);

  // Removing it asks first; after confirming it is gone from this player's history, but Sara keeps hers.
  await player.page.getByRole("button", { name: "Remove from my history" }).click();
  await expect(player.page.getByText("Remove this game from your history?")).toBeVisible();
  await player.page.getByRole("button", { name: "Cancel" }).click();
  await expect(row).toHaveCount(1);
  await player.page.getByRole("button", { name: "Remove from my history" }).click();
  await player.page.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(row).toHaveCount(0);
  await player.page.reload();
  await expect(player.page.getByText("My saved games")).toBeVisible();
  await expect(player.page.locator(".saved-row", { hasText: "Charades" })).toHaveCount(0);
  await phones[1].page.goto("/");
  await expect(phones[1].page.locator(".saved-row", { hasText: "Charades" })).toHaveCount(1, { timeout: 15000 });

  for (const c of [host, ...phones]) await c.context.close();
});
