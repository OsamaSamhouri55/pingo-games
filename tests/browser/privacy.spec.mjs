import { test, expect } from "@playwright/test";

// The privacy page: public, in English at "/en/privacy" (left to right) and Arabic at "/privacy" (right to left).
test("privacy page in English lists what is kept and how to delete it", async ({ page }) => {
  await page.goto("/en/privacy");
  await expect(page.locator(".landing")).toHaveAttribute("dir", "ltr");
  await expect(page.getByRole("heading", { level: 1, name: "Privacy" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "What we keep" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Your choices" })).toBeVisible();
  await expect(page.locator(".privacy-section")).toHaveCount(5);
});

test("privacy page in Arabic is right-to-left and is linked from the landing page footer", async ({ page }) => {
  await page.goto("/privacy");
  await expect(page.locator(".landing")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1, name: "الخصوصية" })).toBeVisible();
  await page.goto("/");
  await page.locator(".land-footer").getByRole("link", { name: "الخصوصية" }).click();
  await expect(page).toHaveURL(/\/privacy$/);
});
