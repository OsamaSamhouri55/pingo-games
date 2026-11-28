import { test, expect } from "@playwright/test";
import { newPlayerContext, openHostRoom, joinAs } from "./helpers.mjs";

// Five right: the prompt shows on the TV and in the phone's prompt card; a wrong answer scores nothing; the host ends the game.
test("five right: prompt on TV and phone, a miss scores nothing, the game ends", async ({ browser }) => {
  const host = await newPlayerContext(browser);
  const code = await openHostRoom(host.page);
  const ali = await newPlayerContext(browser);
  await joinAs(ali.page, code, "Ali");
  const sara = await newPlayerContext(browser);
  await joinAs(sara.page, code, "Sara");
  await expect(host.page.getByText("Sara", { exact: true }).first()).toBeVisible();

  await host.page.getByRole("tab", { name: "Five right" }).click();
  await host.page.getByRole("button", { name: "Start game" }).click();
  await expect(host.page.getByText(/Five right · prompt 1 of/)).toBeVisible();
  const prompt = (await host.page.locator(".mafia-tv .tv-headline").first().textContent()).trim();
  await expect(ali.page.locator(".prompt-card")).toHaveText(prompt);

  await ali.page.locator("form input").fill("zzzz not an answer");
  await ali.page.locator("form").getByRole("button").click();
  await expect(host.page.locator(".card-row .stepper-value").first()).toHaveText("0");

  await host.page.getByRole("button", { name: "Final scores" }).click();
  await expect(host.page.getByText("Game over")).toBeVisible();

  for (const c of [host, ali, sara]) await c.context.close();
});
