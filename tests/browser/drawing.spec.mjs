import { test, expect } from "@playwright/test";
import { newPlayerContext, openHostRoom, joinAs } from "./helpers.mjs";

// Drawing: the drawer sees the word, draws a red line that shows on the TV, a guess shows on the TV, and Undo takes the line back.
test("drawing: draw in colour, see it on the TV, guess, and undo", async ({ browser }) => {
  const host = await newPlayerContext(browser);
  const code = await openHostRoom(host.page);
  const ali = await newPlayerContext(browser);
  await joinAs(ali.page, code, "Ali");
  const sara = await newPlayerContext(browser);
  await joinAs(sara.page, code, "Sara");
  await expect(host.page.getByText("Sara", { exact: true }).first()).toBeVisible();

  await host.page.getByRole("tab", { name: "Draw & guess" }).click();
  await host.page.getByRole("button", { name: "Start game" }).click();

  // Whoever got the word card is the drawer.
  const both = [ali, sara];
  let drawer = null;
  for (const p of both) {
    const has = await p.page.getByRole("button", { name: "Start drawing" }).waitFor({ timeout: 8000 }).then(() => true, () => false);
    if (has) { drawer = p; break; }
  }
  expect(drawer).not.toBeNull();
  const guesser = both.find((p) => p !== drawer);
  await drawer.page.getByRole("button", { name: "Start drawing" }).click();
  await drawer.page.getByRole("button", { name: "Red" }).click();

  const pad = drawer.page.locator(".draw-pad");
  const box = await pad.boundingBox();
  await drawer.page.mouse.move(box.x + 30, box.y + 30);
  await drawer.page.mouse.down();
  for (let i = 1; i <= 10; i++) await drawer.page.mouse.move(box.x + 30 + i * 15, box.y + 30 + i * 10);
  await drawer.page.mouse.up();
  await expect(host.page.locator(".draw-paper polyline")).toHaveCount(1);
  await expect(host.page.locator(".draw-paper polyline")).toHaveAttribute("stroke", "var(--color-primary)");

  await guesser.page.getByPlaceholder(/guess/i).fill("zzzz");
  await guesser.page.getByRole("button", { name: "Send guess" }).click();
  await expect(host.page.locator(".card-row", { hasText: "zzzz" })).toBeVisible();

  await drawer.page.getByRole("button", { name: "Undo" }).click();
  await expect(host.page.locator(".draw-paper polyline")).toHaveCount(0);

  for (const c of [host, ali, sara]) await c.context.close();
});
