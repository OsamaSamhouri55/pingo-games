// Browser tests (Playwright). They start the local Worker and the web app, then run in Chromium.
// Run: pnpm test:browser        Live: BASE_URL=https://pingoapp.me (no servers are started; accounts are created on the live site,
// so only run it there when you decide to).
import { defineConfig, devices } from "@playwright/test";

const live = !!process.env.BASE_URL;
const baseURL = process.env.BASE_URL ?? "http://localhost:5173";
export default defineConfig({
  testDir: "tests/browser",
  globalSetup: "./tests/browser/global-setup.mjs",
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    // Every page the tests open (the built-in `page` fixture included) declines analytics, so the consent banner never covers the UI.
    storageState: {
      cookies: [],
      origins: [{ origin: baseURL, localStorage: [{ name: "pingo.analytics", value: "no" }] }],
    },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: live ? undefined : [
    {
      command: "pnpm --filter @pingo/server db:migrate:local && pnpm --filter @pingo/server exec wrangler dev --persist-to ../../.wrangler-state.nosync --var PUBLIC_ORIGIN:http://localhost:5173 --var SIGNUP_PER_ADDRESS_PER_HOUR:1000",
      url: "http://127.0.0.1:8787/api/health",
      reuseExistingServer: true,
      timeout: 120_000,
    },
    {
      command: "pnpm --filter @pingo/web dev --port 5173 --strictPort",
      url: "http://localhost:5173/",
      reuseExistingServer: true,
      timeout: 120_000,
    },
  ],
});
