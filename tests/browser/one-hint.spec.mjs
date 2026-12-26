import { test, expect } from "@playwright/test";
import { newPlayerContext, openHostRoom, joinAs, pageHasWord } from "./helpers.mjs";

// One Hint (One hint) with a host screen and three phones: the guesser never sees the word; the others do.
test("one hint: one guesser, three clue-givers, the guess is judged", async ({ browser }) => {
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

  await host.page.locator('[data-game="oneHint"]').click();
  await host.page.getByRole("button", { name: "Start game" }).click();

  // Find the guesser and the givers from what each phone shows.
  await expect(host.page.getByText(/Round 1 of/)).toBeVisible();
  let guesser = null;
  const givers = [];
  for (const p of phones) {
    const role = p.page.getByText("You are the guesser").or(p.page.getByText(/^Word: /));
    await expect(role.first()).toBeVisible({ timeout: 15000 });
    if (await p.page.getByText("You are the guesser").count()) guesser = p;
    else givers.push(p);
  }
  expect(guesser).not.toBeNull();
  expect(givers.length).toBe(2);

  // The givers see the secret word; read it from one of them.
  const wordLine = await givers[0].page.getByText(/^Word: /).textContent();
  const word = wordLine.replace(/^Word:\s*/, "").trim();
  expect(word.length).toBeGreaterThan(0);

  // The guesser must not see the word anywhere on the phone.
  expect(await pageHasWord(guesser.page, word), "the word on the guesser's phone").toBe(false);

  // Each giver sends one clue.
  for (const [i, g] of givers.entries()) {
    await g.page.getByPlaceholder("One word, no spaces").fill(`clue${i}`);
    await g.page.getByRole("button", { name: "Send" }).click();
    await expect(g.page.getByText("Your clue is sent")).toBeVisible();
  }

  // The host reveals the clues, the guesser types a guess, and the host marks it right.
  await host.page.getByRole("button", { name: "Reveal the clues" }).click();
  await guesser.page.getByPlaceholder("Type your guess").fill("guess");
  await guesser.page.getByRole("button", { name: "Guess" }).click();
  await host.page.getByRole("button", { name: "Right" }).click();

  // After the judge, the host screen shows the word and the score.
  await expect(host.page.getByText(`Word: ${word}`)).toBeVisible();
  await expect(host.page.getByText("Score", { exact: true }).first()).toBeVisible();

  for (const c of [host, ...phones]) await c.context.close();
});
