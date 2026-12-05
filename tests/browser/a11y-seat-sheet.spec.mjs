import { test, expect } from "@playwright/test";
import { newPlayerContext, joinAs } from "./helpers.mjs";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const randomCode = () => Array.from({ length: 4 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join("");

// A11Y-004: the host's seat sheet takes focus when it opens, Escape closes it, and focus returns to the seat it came from.
test("seat sheet: keyboard opens it, focus moves in, Escape returns focus to the seat", async ({ browser }) => {
  const code = randomCode();
  const ali = await newPlayerContext(browser);
  await joinAs(ali.page, code, "Ali");
  const sara = await newPlayerContext(browser);
  await joinAs(sara.page, code, "Sara");

  const seatButton = ali.page.getByRole("button", { name: /Sara/ });
  await seatButton.focus();
  await ali.page.keyboard.press("Enter");
  await expect(ali.page.locator(".seat-sheet")).toBeVisible();
  await expect(ali.page.locator(".seat-sheet h3")).toBeFocused();

  await ali.page.keyboard.press("Escape");
  await expect(ali.page.locator(".seat-sheet")).toHaveCount(0);
  await expect(seatButton).toBeFocused();

  for (const c of [ali, sara]) await c.context.close();
});

// A11Y-005: the join-by-code screen outlines the box for the next digit while the input has focus.
test("join by code: the next box is marked while the input has focus", async ({ browser }) => {
  const ali = await newPlayerContext(browser);
  await ali.page.goto("/join");
  await expect(ali.page.locator(".code-box.current")).toHaveCount(1);
  await ali.page.keyboard.type("AB");
  await expect(ali.page.locator(".code-box.current")).toHaveCount(1);
  await expect(ali.page.locator(".code-box").nth(2)).toHaveClass(/current/);
  await ali.context.close();
});
