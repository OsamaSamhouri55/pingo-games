import { test, expect } from "@playwright/test";
import { newPlayerContext, openHostRoom, joinAs } from "./helpers.mjs";

// Word chain: a word shows big on the TV and sets the next letter; a word with the wrong letter costs a life.
test("word chain: a good word sets the letter, a wrong one costs a life", async ({ browser }) => {
  const host = await newPlayerContext(browser);
  const code = await openHostRoom(host.page);
  const ali = await newPlayerContext(browser);
  await joinAs(ali.page, code, "Ali");
  const sara = await newPlayerContext(browser);
  await joinAs(sara.page, code, "Sara");
  await expect(host.page.getByText("Sara", { exact: true }).first()).toBeVisible();

  await host.page.getByRole("tab", { name: "Word chain" }).click();
  await host.page.getByRole("button", { name: "Start game" }).click();

  // Whoever has the letter card goes first.
  let first = null;
  for (const p of [ali, sara]) {
    if (await p.page.getByText("Start with the letter").waitFor({ timeout: 6000 }).then(() => true, () => false)) { first = p; break; }
  }
  expect(first).not.toBeNull();
  const second = first === ali ? sara : ali;

  await first.page.locator("form input").fill("بيت");
  await first.page.getByRole("button", { name: "Send" }).click();
  await expect(host.page.locator(".chain-word")).toHaveText("بيت");
  await expect(second.page.locator(".chain-letter")).toHaveText("ت");

  await second.page.locator("form input").fill("قلم");
  await second.page.getByRole("button", { name: "Send" }).click();
  await expect(second.page.getByText("You lost a life")).toBeVisible();
  await expect(second.page.getByText("You have 2 lives left")).toBeVisible();

  for (const c of [host, ali, sara]) await c.context.close();
});
