import { test, expect } from "@playwright/test";
import { newPlayerContext, openHostRoom, joinAs } from "./helpers.mjs";

// Fill the list (team race): a wrong answer comes back as a miss; ending the list shows the answers nobody found.
test("fill the list: a miss, then the host ends the list and the rest is revealed", async ({ browser }) => {
  const host = await newPlayerContext(browser);
  const code = await openHostRoom(host.page);
  const ali = await newPlayerContext(browser);
  await joinAs(ali.page, code, "Ali");
  const sara = await newPlayerContext(browser);
  await joinAs(sara.page, code, "Sara");
  await expect(host.page.getByText("Sara", { exact: true }).first()).toBeVisible();

  await host.page.getByRole("tab", { name: "Fill the List" }).click();
  await host.page.getByRole("button", { name: "Start game" }).click();
  await expect(host.page.locator(".fl-slot").first()).toBeVisible();
  const slots = await host.page.locator(".fl-slot").count();
  expect(slots).toBeGreaterThan(1);

  await ali.page.getByPlaceholder("Type an answer, press Enter").fill("zzzz not an answer");
  await ali.page.getByRole("button", { name: "Send" }).click();
  await expect(ali.page.getByText("✗ Not on the list")).toBeVisible();

  await host.page.getByRole("button", { name: "End the list, show the rest" }).click();
  await expect(host.page.locator(".fl-slot.missed")).toHaveCount(slots);

  for (const c of [host, ali, sara]) await c.context.close();
});
