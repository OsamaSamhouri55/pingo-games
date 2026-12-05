import { test, expect } from "@playwright/test";

// A11Y-023: the first Tab stop is a skip link; Enter moves focus to the main content.
test("skip link: Tab reaches it and Enter moves focus to the main content", async ({ page }) => {
  await page.goto("/en/privacy");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to main content" });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
});
