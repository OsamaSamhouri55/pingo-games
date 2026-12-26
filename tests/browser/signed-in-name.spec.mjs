import { test, expect } from "@playwright/test";

// Sign-up is limited to 10 accounts per hour per address (SEC-004). This file uses its own address.
test.use({ extraHTTPHeaders: { "cf-connecting-ip": `10.${1 + Math.floor(Math.random() * 254)}.${1 + Math.floor(Math.random() * 254)}.${1 + Math.floor(Math.random() * 254)}` } });

// A signed-in player finds their name in the top bar on the home page, and can sign out to the login screen. On the
// home page's narrow column the name and sign-out are in the account menu (the avatar button).
test("the signed-in user's name shows in the top bar, and sign-out returns to login", async ({ page }) => {
  const suffix = Math.random().toString(36).slice(2, 8);
  const displayName = "PW " + suffix;
  const res = await page.request.post("/api/auth/register", {
    data: { username: "pw" + suffix, password: "pw-test-pass-1", displayName },
  });
  expect(res.status()).toBe(201);

  await page.goto("/");
  await page.getByRole("button", { name: new RegExp(displayName) }).click();
  const menu = page.getByRole("dialog");
  await expect(menu.getByText(displayName, { exact: false })).toBeVisible();

  await menu.getByRole("button", { name: /تسجيل خروج|Sign out/ }).click();
  // Signed out, "/" shows the landing page; "Start a game" opens sign-in.
  await expect(page.getByRole("button", { name: /Start a game|ابدأ لعبة/ }).first()).toBeVisible();
  await page.getByRole("button", { name: /Start a game|ابدأ لعبة/ }).first().click();
  await expect(page.getByText(/سجّل دخولك للعب|Log in to play/)).toBeVisible();
});
