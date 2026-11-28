import { test, expect } from "@playwright/test";
import { newPlayerContext, openHostRoom, joinAs } from "./helpers.mjs";

// Mafia with the app as narrator: every phone gets a secret role; the big screen shows the night and no roles.
test("mafia (app narrator): roles are secret and the night starts", async ({ browser }) => {
  const host = await newPlayerContext(browser);
  const code = await openHostRoom(host.page);
  const names = ["Ali", "Sara", "Omar", "Lina", "Basel"];
  const phones = [];
  for (const n of names) {
    const p = await newPlayerContext(browser);
    await joinAs(p.page, code, n);
    phones.push(p);
  }
  for (const n of names) await expect(host.page.getByText(n, { exact: true }).first()).toBeVisible();

  await host.page.getByRole("tab", { name: "Mafia" }).click();
  await expect(host.page.getByRole("button", { name: "The app" })).toBeVisible();
  await host.page.getByRole("button", { name: "Start game" }).click();

  // The big screen shows the night, and no role names.
  await expect(host.page.getByText("The city sleeps").or(host.page.getByText(/Night/)).first()).toBeVisible({ timeout: 15000 });
  const roleNames = ["Mafia", "Secret Mafia", "Mafia Jack", "Sheikh", "Queen", "Sniper", "Citizen Jack", "Citizen"];
  for (const r of roleNames) await expect(host.page.getByText(r, { exact: true })).toHaveCount(0);

  // Every phone shows its own role. Citizens see theirs with a Ready button; the others see a night choice.
  for (const p of phones) {
    // The role stays hidden until the player taps it, so people nearby cannot see it.
    await p.page.getByRole("button", { name: "Tap to see your role" }).click();
    const hasRole = p.page.getByText(/^(Mafia|Secret Mafia|Mafia Jack|Sheikh|Queen|Sniper|Citizen Jack|Citizen)$/).first();
    await expect(hasRole).toBeVisible({ timeout: 15000 });
  }

  for (const c of [host, ...phones]) await c.context.close();
});
