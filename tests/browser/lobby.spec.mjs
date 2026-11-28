import { test, expect } from "@playwright/test";
import { newPlayerContext, openHostRoom, joinAs } from "./helpers.mjs";

// Lobby: two phones join the big screen; the host kicks one; that phone shows the kicked state.
test("lobby: kick removes a player and the phone shows kicked", async ({ browser }) => {
  const host = await newPlayerContext(browser);
  const code = await openHostRoom(host.page);
  const sara = await newPlayerContext(browser);
  const ali = await newPlayerContext(browser);
  await joinAs(sara.page, code, "Sara");
  await joinAs(ali.page, code, "Ali");
  await expect(host.page.getByText("Sara", { exact: true }).first()).toBeVisible();
  await expect(host.page.getByText("Ali", { exact: true }).first()).toBeVisible();

  await host.page.locator(".tv-player", { hasText: "Sara" }).getByRole("button", { name: "Kick" }).click();

  await expect(sara.page.getByText("You were removed from the room")).toBeVisible({ timeout: 15000 });
  await expect(host.page.locator(".tv-player", { hasText: "Sara" })).toHaveCount(0);
  await expect(host.page.locator(".tv-player", { hasText: "Ali" })).toHaveCount(1);

  for (const c of [host, sara, ali]) await c.context.close();
});
