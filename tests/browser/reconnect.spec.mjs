import { test, expect } from "@playwright/test";
import { newPlayerContext, openHostRoom, joinAs } from "./helpers.mjs";

// A phone that drops shows as offline on the TV, then returns to the same seat when it opens the room again.
test("reconnect: a dropped phone returns to its seat", async ({ browser }) => {
  const host = await newPlayerContext(browser);
  const code = await openHostRoom(host.page);
  const ali = await newPlayerContext(browser);
  await joinAs(ali.page, code, "Ali");
  const tile = host.page.locator(".tv-player", { hasText: "Ali" });
  await expect(tile).toHaveCount(1);

  // The phone drops (page closed).
  await ali.page.close();
  await expect(tile.getByText("Offline", { exact: true })).toBeVisible({ timeout: 15000 });

  // The same phone opens the room again: it rejoins on its own, in the same seat, without a second tile.
  const again = await ali.context.newPage();
  await again.goto(`/join/${code}`);
  await expect(tile.getByText("Offline", { exact: true })).toHaveCount(0, { timeout: 15000 });
  await expect(host.page.locator(".tv-player", { hasText: "Ali" })).toHaveCount(1);
  // The phone is back in its lobby seat (its own row reads "You").
  await expect(again.getByRole("heading", { name: /You're in,/ })).toBeVisible();
  await expect(again.locator(".seat-row.me")).toContainText("1");

  for (const c of [host, ali]) await c.context.close();
});
