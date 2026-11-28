import { test, expect } from "@playwright/test";
import { newPlayerContext, openHostRoom, joinAs } from "./helpers.mjs";

// Secret Hitler with 5 phones: the President nominates, everyone votes Ja, the President discards and the
// Chancellor enacts. Policy cards appear only on the phone whose step it is; the TV shows the enacted policy.
test("secret hitler: nominate, vote, discard, enact", async ({ browser }) => {
  test.setTimeout(120_000);
  const host = await newPlayerContext(browser);
  const code = await openHostRoom(host.page);
  const phones = [];
  for (const n of ["Ali", "Sara", "Omar", "Layla", "Reem"]) {
    const p = await newPlayerContext(browser);
    await joinAs(p.page, code, n);
    phones.push(p);
  }
  await expect(host.page.getByText("Reem", { exact: true }).first()).toBeVisible();
  await host.page.getByRole("tab", { name: "Secret Hitler" }).click();
  await host.page.getByRole("button", { name: "Start game" }).click();

  const findPhone = async (text) => {
    for (let round = 0; round < 20; round++) {
      for (const p of phones) if (await p.page.getByText(text, { exact: true }).isVisible()) return p;
      await phones[0].page.waitForTimeout(300);
    }
    return null;
  };

  const president = await findPhone("Nominate a Chancellor");
  expect(president).not.toBeNull();
  await president.page.locator(".pick-row").first().click();
  await president.page.getByRole("button", { name: "Nominate" }).click();

  for (const p of phones) {
    await expect(p.page.getByText("Secret vote")).toBeVisible();
    await p.page.getByRole("button", { name: "Ja!" }).click();
  }

  // Only the President holds three cards.
  await expect(president.page.locator(".sh-card")).toHaveCount(3);
  for (const p of phones) if (p !== president) await expect(p.page.locator(".sh-card")).toHaveCount(0);
  await president.page.locator(".sh-card").first().click();
  await president.page.getByRole("button", { name: "Discard this" }).click();

  const chancellor = await findPhone("Choose the policy to enact");
  expect(chancellor).not.toBeNull();
  await expect(chancellor.page.locator(".sh-card")).toHaveCount(2);
  await expect(president.page.getByText("You are President")).toBeVisible();
  await chancellor.page.locator(".sh-card").first().click();
  await chancellor.page.getByRole("button", { name: "Enact this" }).click();

  await expect(host.page.locator(".sh-slot.on")).toHaveCount(1);
  for (const c of [host, ...phones]) await c.context.close();
});
