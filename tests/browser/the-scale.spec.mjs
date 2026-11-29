import { test, expect } from "@playwright/test";
import { newPlayerContext, openHostRoom, joinAs } from "./helpers.mjs";

// The Scale (المقياس): one giver sees the secret target; the other players place markers; the host reveals the target and scores.
test("the scale: giver sees the target, markers are placed, the reveal scores", async ({ browser }) => {
  const host = await newPlayerContext(browser);
  const code = await openHostRoom(host.page);
  const names = ["Ali", "Sara", "Omar"];
  const phones = [];
  for (const n of names) {
    const p = await newPlayerContext(browser);
    await joinAs(p.page, code, n);
    phones.push(p);
  }
  for (const n of names) await expect(host.page.getByText(n, { exact: true }).first()).toBeVisible();

  await host.page.locator('[data-game="scale"]').click();
  await host.page.getByRole("button", { name: "Two teams" }).click();
  await host.page.getByRole("button", { name: "Start game" }).click();
  await expect(host.page.getByText(/Round 1 of/)).toBeVisible();

  // Find the giver. Only the giver sees the target; everyone else is told to wait for the clue.
  let giver = null;
  const others = [];
  for (const p of phones) {
    const role = p.page.getByText("You are the giver").or(p.page.getByText("Waiting for the clue"));
    await expect(role.first()).toBeVisible({ timeout: 15000 });
    if (await p.page.getByText("You are the giver").count()) giver = p;
    else others.push(p);
  }
  expect(giver).not.toBeNull();
  expect(others.length).toBe(2);

  // The giver says the clue out loud and confirms on the phone.
  await giver.page.getByRole("button", { name: "Clue given" }).click();
  await expect(host.page.getByText(/Markers placed: 0 of/)).toBeVisible();

  // Each other player places the marker on their phone.
  for (const p of others) {
    await p.page.getByRole("button", { name: "Place the marker" }).click();
  }
  // Teams are random: the two other players are on one team or two, so 1 or 2 markers.
  await expect(host.page.getByText(/Markers placed: [12] of 2 teams/)).toBeVisible();

  // The host reveals the target: the teams are scored.
  await host.page.getByRole("button", { name: "Reveal the target" }).click();
  await expect(host.page.getByText(/\+\d+ points|\+0 points/).first()).toBeVisible();

  for (const c of [host, ...phones]) await c.context.close();
});
