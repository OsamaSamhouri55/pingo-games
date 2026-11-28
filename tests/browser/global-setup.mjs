// Warm-up before the browser tests: open the app once so Vite finishes preparing its dependencies.
// Without this, the first tests of a run can time out while the dev server is still bundling.
import { chromium } from "@playwright/test";

export default async function globalSetup(config) {
  if (process.env.BASE_URL) return; // live runs need no warm-up
  const baseURL = config.projects[0].use.baseURL;
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const path of ["/", "/en", "/start"]) {
    await page.goto(baseURL + path, { waitUntil: "networkidle", timeout: 120_000 }).catch(() => {});
  }
  await browser.close();
}
