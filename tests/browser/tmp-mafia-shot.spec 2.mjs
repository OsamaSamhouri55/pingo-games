import { test } from "@playwright/test";
import { newPlayerContext, openHostRoom } from "./helpers.mjs";
test("mafia setup shot", async ({ browser }) => {
  const host = await newPlayerContext(browser);
  await host.page.setViewportSize({ width: 1280, height: 1100 });
  await openHostRoom(host.page);
  await host.page.getByRole("tab", { name: "Mafia" }).click();
  await host.page.locator("#game-picker").scrollIntoViewIfNeeded();
  await host.page.waitForTimeout(500);
  await host.page.locator("#game-picker").screenshot({ path: "/tmp/pingo-shots/mafia-setup.png" });
});
