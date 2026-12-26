// The top bar on every screen. A phone gets one row: brand, connection dot, language and the account button, whose menu
// holds the name, theme and sign-out. A wide host screen shows every control with its words. A lost connection or an
// out-of-date page puts its words on screen, with Reload when the page is out of date.
import { test, expect } from "@playwright/test";
import { newPlayerContext, openHostRoom } from "./helpers.mjs";

const L = {
  en: { account: /^Signed in as /, mode: /^(Dark|Light) mode$/, signOut: "Sign out", reconnecting: /Reconnecting/, outdated: "Reload the page to keep playing", reload: "Reload" },
  ar: { account: /^مسجّل دخولك: /, mode: /^الوضع (الداكن|الفاتح)$/, signOut: "تسجيل خروج", reconnecting: /جاري إعادة الاتصال/, outdated: "أعد تحميل الصفحة للمتابعة", reload: "أعد التحميل" },
};
const shownWidth = (locator) => locator.evaluate((e) => e.getBoundingClientRect().width);

test("on a phone the bar is one row with every control at 48 px, in Arabic and English", async ({ browser }) => {
  const host = await newPlayerContext(browser);
  const code = await openHostRoom(host.page);
  for (const lang of ["en", "ar"]) {
    const phone = await newPlayerContext(browser, lang);
    await phone.page.goto(`/join/${code}`);
    await phone.page.locator(".topbar .dot.open").waitFor({ state: "attached" });
    for (const width of [320, 390]) {
      await phone.page.setViewportSize({ width, height: 800 });
      const bar = await phone.page.locator("header.topbar").evaluate((h) => {
        const parts = [...h.querySelectorAll(".brand, .status, .account, .seg")].map((e) => e.getBoundingClientRect());
        const middles = parts.map((r) => r.top + r.height / 2);
        const buttons = [...h.querySelectorAll("button")].map((b) => b.getBoundingClientRect()).filter((r) => r.width > 0);
        return {
          height: h.getBoundingClientRect().height,
          spread: Math.max(...middles) - Math.min(...middles),
          smallest: Math.min(...buttons.flatMap((r) => [r.width, r.height])),
          overflow: document.documentElement.scrollWidth > innerWidth,
        };
      });
      expect(bar.spread, `${lang} ${width}: one row`).toBeLessThan(6);
      expect(bar.height, `${lang} ${width}: bar height`).toBeLessThan(90);
      expect(bar.smallest, `${lang} ${width}: tap size`).toBeGreaterThanOrEqual(48);
      expect(bar.overflow, `${lang} ${width}: sideways scroll`).toBe(false);
    }
    await phone.context.close();
  }
  await host.context.close();
});

test("the account menu shows the name, switches the theme, stays on screen and closes with Escape or a tap outside", async ({ browser }) => {
  for (const lang of ["en", "ar"]) {
    const phone = await newPlayerContext(browser, lang);
    await phone.page.setViewportSize({ width: 320, height: 700 });
    await phone.page.goto("/");
    const account = phone.page.getByRole("button", { name: L[lang].account });
    await expect(account).toHaveAttribute("aria-expanded", "false");
    await account.click();
    const menu = phone.page.getByRole("dialog", { name: L[lang].account });
    await expect(menu).toBeVisible();
    await expect(account).toHaveAttribute("aria-expanded", "true");
    expect(await shownWidth(menu.locator(".account-name bdi")), `${lang}: name shown`).toBeGreaterThan(20);
    const box = await menu.boundingBox();
    expect(box.x, `${lang}: menu starts on screen`).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, `${lang}: menu ends on screen`).toBeLessThanOrEqual(320);
    await expect(menu.getByRole("button", { name: L[lang].signOut })).toBeVisible();

    const theme = () => phone.page.evaluate(() => document.documentElement.dataset.theme ?? "device");
    const before = await theme();
    await menu.getByRole("button", { name: L[lang].mode }).click();
    expect(await theme()).not.toBe(before);

    await phone.page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
    expect(await phone.page.evaluate(() => document.activeElement?.classList.contains("account-btn"))).toBe(true);

    await account.click();
    await expect(menu).toBeVisible();
    await phone.page.mouse.click(160, 600);
    await expect(menu).toHaveCount(0);
    await phone.context.close();
  }
});

test("a wide host screen shows the connection words and the player's name", async ({ browser }) => {
  const host = await newPlayerContext(browser);
  await host.page.setViewportSize({ width: 1920, height: 1080 });
  await openHostRoom(host.page);
  await expect(host.page.getByRole("status").filter({ hasText: "Connected" })).toBeVisible();
  expect(await shownWidth(host.page.locator(".topbar .status-text"))).toBeGreaterThan(40);
  expect(await shownWidth(host.page.locator(".topbar .session-name"))).toBeGreaterThan(40);
  await expect(host.page.locator(".topbar .account-btn")).toBeHidden();
  await host.context.close();
});

test("on a phone a lost connection shows its words, and an out-of-date page says so with a Reload button", async ({ browser }) => {
  for (const lang of ["en", "ar"]) {
    const lost = await newPlayerContext(browser, lang);
    await lost.page.setViewportSize({ width: 360, height: 800 });
    await lost.page.routeWebSocket(/\/ws\//, (ws) => ws.close({ code: 4000, reason: "gone" }));
    await lost.page.goto("/join/ABCD");
    const words = lost.page.locator(".topbar .status-text");
    await expect(words).toHaveText(L[lang].reconnecting);
    await expect.poll(() => shownWidth(words), { timeout: 8000 }).toBeGreaterThan(40);
    await lost.context.close();

    const old = await newPlayerContext(browser, lang);
    await old.page.setViewportSize({ width: 360, height: 800 });
    await old.page.routeWebSocket(/\/ws\//, (ws) => ws.close({ code: 4426, reason: "reload_required" }));
    await old.page.goto("/join/ABCD");
    const notice = old.page.locator(".topbar .status-text");
    await expect(notice).toHaveText(L[lang].outdated, { timeout: 20000 });
    expect(await shownWidth(notice)).toBeGreaterThan(100);
    const reload = old.page.getByRole("button", { name: L[lang].reload, exact: true });
    await expect(reload).toBeVisible();
    expect((await reload.boundingBox()).height).toBeGreaterThanOrEqual(48);
    await old.context.close();
  }
});
