import { test, expect } from "@playwright/test";
import { newPlayerContext, openHostRoom, joinAs } from "./helpers.mjs";

// Who am I: each phone sees the others' cards and "?" for its own; a player says "I know" and the host marks it right.
test("who am I: own card hidden, others shown, a right guess scores", async ({ browser }) => {
  const host = await newPlayerContext(browser);
  const code = await openHostRoom(host.page);
  const ali = await newPlayerContext(browser);
  await joinAs(ali.page, code, "Ali");
  const sara = await newPlayerContext(browser);
  await joinAs(sara.page, code, "Sara");
  await expect(host.page.getByText("Sara", { exact: true }).first()).toBeVisible();

  await host.page.getByRole("tab", { name: "Who am I" }).click();
  await host.page.getByRole("button", { name: "Start game" }).click();

  // Ali sees Sara's card but a "?" for his own; Sara sees Ali's.
  await expect(ali.page.getByText("Your card is hidden from you")).toBeVisible();
  await expect(ali.page.locator(".card-row", { hasText: "Sara" }).locator(".card-tag")).not.toHaveText("?");
  await expect(ali.page.locator(".card-row", { hasText: "You" }).locator(".card-tag")).toHaveText("?");
  const aliCard = (await sara.page.locator(".card-row", { hasText: "Ali" }).locator(".card-tag").textContent()).trim();
  expect(await ali.page.content()).not.toContain(aliCard);

  await ali.page.getByRole("button", { name: /I know/ }).click();
  await expect(ali.page.getByText("Say your answer out loud before the time runs out")).toBeVisible();
  await host.page.getByRole("button", { name: /Right/ }).click();
  await expect(host.page.locator(".name-chip", { hasText: "Ali · 1" })).toBeVisible();

  for (const c of [host, ali, sara]) await c.context.close();
});
