import { test, expect } from "@playwright/test";
import { newPlayerContext, openHostRoom, joinAs, pageHasWord } from "./helpers.mjs";

// Who am I: each phone sees the others' cards and "?" for its own; a player says "I know" and the host marks it right.
test("who am I: own card hidden, others shown, a right guess scores", async ({ browser }) => {
  const host = await newPlayerContext(browser);
  const code = await openHostRoom(host.page);
  const ali = await newPlayerContext(browser);
  await joinAs(ali.page, code, "Ali");
  const sara = await newPlayerContext(browser);
  await joinAs(sara.page, code, "Sara");
  await expect(host.page.getByText("Sara", { exact: true }).first()).toBeVisible();

  await host.page.locator('[data-game="whoAmI"]').click();
  await host.page.getByRole("button", { name: "Start game" }).click();

  // Ali sees Sara's card but a "?" for his own; Sara sees Ali's.
  await expect(ali.page.getByText("Your card is hidden from you")).toBeVisible();
  await expect(ali.page.locator(".card-row", { hasText: "Sara" }).locator(".card-tag")).not.toHaveText("?");
  await expect(ali.page.locator(".card-row", { hasText: "You" }).locator(".card-tag")).toHaveText("?");
  const aliCard = (await sara.page.locator(".card-row", { hasText: "Ali" }).locator(".card-tag").textContent()).trim();
  // His card is in none of the card boxes, and nowhere else on his phone. The boxes are checked exactly, because one card
  // can be a word of another ("مكتبة" in "أمين مكتبة").
  expect((await ali.page.locator(".card-tag").allTextContents()).map((s) => s.trim())).not.toContain(aliCard);
  expect(await pageHasWord(ali.page, aliCard, { except: ".card-tag" }), "Ali's own card on his phone").toBe(false);

  await ali.page.getByRole("button", { name: /I know/ }).click();
  await expect(ali.page.getByText("Say your answer out loud before the time runs out")).toBeVisible();
  await host.page.getByRole("button", { name: /Right/ }).click();
  await expect(host.page.locator(".name-chip", { hasText: "Ali · 1" })).toBeVisible();

  for (const c of [host, ali, sara]) await c.context.close();
});
