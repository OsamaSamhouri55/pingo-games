import { test, expect } from "@playwright/test";
import { newPlayerContext, joinAs } from "./helpers.mjs";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const randomCode = () => Array.from({ length: 4 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join("");

// With no big screen, the first phone is host. It opens another player's seat menu and hands over the host role.
test("seat menu: the host phone swaps a seat and makes another player host", async ({ browser }) => {
  const code = randomCode();
  const ali = await newPlayerContext(browser);
  await joinAs(ali.page, code, "Ali");
  const sara = await newPlayerContext(browser);
  await joinAs(sara.page, code, "Sara");
  const omar = await newPlayerContext(browser);
  await joinAs(omar.page, code, "Omar");

  // Ali is host: his "You" row has the host badge, and he has no "waiting" button.
  await expect(ali.page.locator(".seat-row.me .tag", { hasText: "Host" })).toBeVisible();
  await expect(ali.page.getByRole("button", { name: "Waiting for the host" })).toHaveCount(0);

  // Swap Sara (seat 2) with Omar (seat 3).
  await ali.page.locator(".seat-row", { hasText: "Sara" }).click();
  await ali.page.getByRole("button", { name: "Swap seat with Omar" }).click();
  await expect(sara.page.getByRole("heading", { name: /You're in,/ })).toBeVisible();
  await expect(sara.page.locator(".seat-row.me")).toContainText("3");

  // Make Sara the host: her phone shows the host badge on her own row, and Ali now waits for the host.
  await ali.page.locator(".seat-row", { hasText: "Sara" }).click();
  await ali.page.getByRole("button", { name: "Make Sara the host" }).click();
  await expect(sara.page.locator(".seat-row.me .tag", { hasText: "Host" })).toBeVisible();
  await expect(ali.page.getByRole("button", { name: "Waiting for the host" })).toBeVisible();

  for (const c of [ali, sara, omar]) await c.context.close();
});
