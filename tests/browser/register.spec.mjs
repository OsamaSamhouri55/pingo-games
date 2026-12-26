import { test, expect } from "@playwright/test";

// Sign-up is limited to 10 accounts per hour per address (SEC-004). This file uses its own address.
test.use({ extraHTTPHeaders: { "cf-connecting-ip": `10.${1 + Math.floor(Math.random() * 254)}.${1 + Math.floor(Math.random() * 254)}.${1 + Math.floor(Math.random() * 254)}` } });

// Create an account: the username rule, the disabled button until the form is valid, then the home screen.
test("register: username rule, disabled until valid, then signed in", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("pingo.lang", "en"));
  await page.goto("/start");
  await page.getByRole("button", { name: "New here — create an account" }).click();
  await expect(page.getByRole("heading", { name: "Create an account" })).toBeVisible();

  const submit = page.getByRole("button", { name: "Create account" });
  await expect(submit).toBeDisabled();

  await page.getByLabel("Username").fill("bad name!");
  await expect(page.getByText("Username must be Arabic or English letters, numbers or underscores")).toBeVisible();
  await expect(page.locator("#su-user")).toHaveClass(/invalid/);

  const suffix = Math.random().toString(36).slice(2, 8);
  await page.getByLabel("Username").fill("pw" + suffix);
  await page.getByLabel("Password").fill("short1");
  await expect(submit).toBeDisabled();
  await page.getByLabel("Password").fill("longer-pass-1");
  await expect(submit).toBeEnabled();
  await submit.click();

  // Signed in: the top bar's account button carries the name (on this narrow column the name itself is in its menu).
  await expect(page.getByRole("button", { name: /^Signed in as / })).toBeVisible();
  await expect(page.getByRole("button", { name: "Delete my data" })).toBeVisible();
});
