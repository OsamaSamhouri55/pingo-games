import { test, expect } from "@playwright/test";

// The landing page: Arabic at "/", English at "/en", the games list with status, and "Start a game" opens sign-in.
test("landing page in English lists the games and opens sign-in", async ({ page }) => {
  await page.goto("/en");
  await expect(page.getByRole("heading", { level: 1, name: "One screen, everyone on their phone" })).toBeVisible();
  await expect(page.locator(".land-games > li")).toHaveCount(16);
  await expect(page.locator(".game-card .tag", { hasText: "Coming soon" })).toHaveCount(0);   // every game is live
  await page.locator(".land-hero").getByRole("button", { name: "Start a game" }).click();
  await expect(page.getByText("Log in to play")).toBeVisible();
});

test("landing page in Arabic is right-to-left", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".landing")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1, name: "شاشة وحدة، وكل واحد بجواله" })).toBeVisible();
});
