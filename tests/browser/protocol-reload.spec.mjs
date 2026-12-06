import { test, expect } from "@playwright/test";
import { newPlayerContext } from "./helpers.mjs";

// OPS-005: a page that is older than the server is refused by the room with close code 4426. The page reloads once to get
// the new code. If the refusal comes back after that reload, the page stops retrying and says so, instead of showing
// "Reconnecting" forever. The refusal is faked here by closing every routed room socket with 4426 right away.
test("protocol refusal: one reload, then the outdated notice and no more retries", async ({ browser }) => {
  const phone = await newPlayerContext(browser);
  const { page } = phone;
  let attempts = 0;
  let loads = 0; // the first page load plus the one reload
  await page.routeWebSocket(/\/ws\//, (ws) => {
    attempts += 1;
    ws.close({ code: 4426, reason: "reload_required" });
  });
  page.on("load", () => { loads += 1; });

  await page.goto("/join/ABCD");

  // First refusal: the page reloads once. Second refusal, after the reload: it stops and shows the notice.
  const notice = page.getByRole("status").filter({ hasText: /Reload the page to keep playing|أعد تحميل الصفحة للمتابعة/ });
  await expect(notice).toBeVisible({ timeout: 20000 });
  expect(loads).toBe(2);
  // Dev mode (React StrictMode) opens two sockets per page load, so the exact count is not the point: it must stop growing.
  const atNotice = attempts;
  await page.waitForTimeout(12000);
  expect(attempts).toBe(atNotice);
  await expect(page.getByRole("status").filter({ hasText: /Reconnecting|جاري إعادة الاتصال/ })).toHaveCount(0);

  await phone.context.close();
});
