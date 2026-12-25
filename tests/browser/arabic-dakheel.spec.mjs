import { test, expect } from "@playwright/test";
import { newPlayerContext } from "./helpers.mjs";

// The whole Al-Dakheel round in Arabic: the TV and every phone run the app in Arabic (RTL) from the first page load.
// The other specs drive the English app; this one checks that a game can be played end to end in Arabic.
test("arabic: al-dakheel round in Arabic, the others vote out the spy", async ({ browser }) => {
  const host = await newPlayerContext(browser, "ar");
  await host.page.goto("/");
  await host.page.getByRole("button", { name: "ابدأ غرفة جديدة" }).click();
  await host.page.waitForURL(/\/host\/[A-Z2-9]{4}$/);
  const code = host.page.url().match(/\/host\/([A-Z2-9]{4})$/)[1];
  await expect(host.page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(host.page.locator("html")).toHaveAttribute("lang", "ar");

  const names = ["علي", "سارة", "عمر", "لينا"];
  const phones = [];
  for (const n of names) {
    const p = await newPlayerContext(browser, "ar");
    await p.page.goto(`/join/${code}`);
    await expect(p.page.getByText("متصل", { exact: true })).toBeVisible();
    await p.page.getByLabel("اسمك").fill(n);
    await p.page.getByRole("button", { name: "انضم" }).click();
    phones.push({ ...p, name: n });
  }
  for (const n of names) await expect(host.page.getByText(n, { exact: true }).first()).toBeVisible();
  await expect(phones[0].page.locator("html")).toHaveAttribute("dir", "rtl");

  await host.page.locator('[data-game="dakheel"]').click();
  await host.page.getByRole("button", { name: "ابدأ اللعبة" }).click();

  // Each phone opens its card: exactly one is the spy ("أنت الدخيل").
  let spy = null;
  for (const p of phones) {
    await p.page.getByRole("button", { name: "اضغط لترى كلمتك" }).click();
    if (await p.page.getByText("أنت الدخيل").count()) spy = p;
  }
  expect(spy).not.toBeNull();

  await host.page.getByRole("button", { name: "ابدأ التصويت" }).click();
  for (const p of phones.filter((x) => x !== spy)) {
    await p.page.locator(".pick-row", { hasText: spy.name }).click();
    await p.page.getByRole("button", { name: "صوّت", exact: true }).click();
  }
  await expect(host.page.getByText(/صوّت (3|٣) من (4|٤)/)).toBeVisible();
  await host.page.getByRole("button", { name: "اكشف الدخيل" }).click();
  await expect(host.page.getByText("المواطنين فازوا!")).toBeVisible();

  for (const c of [host, ...phones]) await c.context.close();
});
