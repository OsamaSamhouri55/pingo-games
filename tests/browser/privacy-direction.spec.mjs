import { test, expect } from "@playwright/test";

// The privacy pages set the document's lang and dir from their URL. The app's language hook must not overwrite them.
for (const [path, lang, dir] of [["/privacy", "ar", "rtl"], ["/en/privacy", "en", "ltr"]]) {
  test(`${path} sets lang=${lang} dir=${dir} and keeps them after the app loads`, async ({ page }) => {
    await page.goto(path, { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await expect(page.locator("html")).toHaveAttribute("dir", dir);
  });
}
