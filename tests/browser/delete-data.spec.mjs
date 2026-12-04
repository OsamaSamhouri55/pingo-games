import { test, expect } from "@playwright/test";

// Sign-up is limited to 10 accounts per hour per address (SEC-004). This file uses its own address.
test.use({ extraHTTPHeaders: { "cf-connecting-ip": `10.${1 + Math.floor(Math.random() * 254)}.${1 + Math.floor(Math.random() * 254)}.${1 + Math.floor(Math.random() * 254)}` } });

// Delete my data: typing DELETE removes the account; the same username and password can no longer sign in.
test("delete my data removes the account and its sign-in", async ({ page }) => {
  const suffix = Math.random().toString(36).slice(2, 8);
  const username = "pw" + suffix;
  const password = "pw-test-pass-1";
  const reg = await page.request.post("/api/auth/register", { data: { username, password, displayName: "PW " + suffix } });
  expect(reg.status()).toBe(201);

  await page.addInitScript(() => localStorage.setItem("pingo.lang", "en"));
  await page.goto("/");
  await page.getByRole("button", { name: "Delete my data" }).click();
  const confirm = page.getByRole("button", { name: "Delete permanently" });
  await expect(confirm).toBeDisabled();
  await page.getByLabel("Type DELETE to confirm").fill("DELETE");
  await expect(confirm).toBeEnabled();
  await confirm.click();

  await expect(page.getByRole("button", { name: /Start a game|ابدأ لعبة/ }).first()).toBeVisible();
  const login = await page.request.post("/api/auth/login", { data: { username, password } });
  expect(login.status()).toBe(401);
});
