import { test, expect } from "@playwright/test";
import { newPlayerContext, openHostRoom, joinAs } from "./helpers.mjs";

// Letters: the player on turn places two tiles on the centre. The rack is random, so the word is either refused
// ("This word isn't accepted", only on that phone) or sent. Then the next player exchanges tiles.
test("letters: play or refusal, then an exchange", async ({ browser }) => {
  const host = await newPlayerContext(browser);
  const code = await openHostRoom(host.page);
  const ali = await newPlayerContext(browser);
  await joinAs(ali.page, code, "Ali");
  const sara = await newPlayerContext(browser);
  await joinAs(sara.page, code, "Sara");
  await expect(host.page.getByText("Sara", { exact: true }).first()).toBeVisible();

  await host.page.getByRole("tab", { name: "Letters" }).click();
  await host.page.getByRole("button", { name: "Start game" }).click();

  let first = null;
  for (const p of [ali, sara]) {
    if (await p.page.getByText("Letters · your turn").waitFor({ timeout: 6000 }).then(() => true, () => false)) { first = p; break; }
  }
  expect(first).not.toBeNull();
  const second = first === ali ? sara : ali;
  await expect(second.page.getByText(/Letters · .+'s turn/)).toBeVisible();
  await expect(first.page.locator(".lt-tile")).toHaveCount(7);

  // Two tiles: centre square and the one after it.
  const cells = first.page.locator(".lt-grid button");
  const tiles = first.page.locator(".lt-tile");
  await tiles.nth(0).click();
  await cells.nth(7 * 15 + 7).click();
  await tiles.nth(1).click();
  await cells.nth(7 * 15 + 8).click();
  await expect(first.page.locator(".lt-word")).toBeVisible();
  await first.page.getByRole("button", { name: "Submit play" }).click();

  const refused = first.page.getByText("This word isn't accepted");
  const sent = first.page.getByText(/You played:/);
  await expect(refused.or(sent)).toBeVisible();
  if (await refused.isVisible()) {
    // only the player who tried it sees the refusal; the TV and the other phone do not
    await expect(second.page.getByText("This word isn't accepted")).toHaveCount(0);
    await first.page.getByRole("button", { name: "Edit" }).click();
    await expect(first.page.getByRole("button", { name: "Submit play" })).toBeVisible();
    await first.page.getByRole("button", { name: "Pass" }).click();
  } else {
    await expect(host.page.getByText(/Last play:/)).toBeVisible();
    await first.page.getByRole("button", { name: "Continue" }).click();
  }

  // The second player swaps two tiles; the turn comes back to the first.
  await expect(second.page.getByText("Letters · your turn")).toBeVisible();
  const before = await second.page.locator(".lt-tile").allTextContents();
  await second.page.getByRole("button", { name: "Exchange tiles" }).click();
  await second.page.locator(".lt-tile").nth(0).click();
  await second.page.locator(".lt-tile").nth(1).click();
  await second.page.getByRole("button", { name: "Swap 2" }).click();
  await expect(first.page.getByText("Letters · your turn")).toBeVisible();
  await expect(second.page.locator(".lt-tile")).toHaveCount(7);
  expect(before.length).toBe(7);

  for (const c of [host, ali, sara]) await c.context.close();
});
