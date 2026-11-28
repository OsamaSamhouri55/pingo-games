import { test, expect } from "@playwright/test";
import { newPlayerContext, openHostRoom, joinAs } from "./helpers.mjs";

async function room(browser, names) {
  const host = await newPlayerContext(browser);
  const code = await openHostRoom(host.page);
  const phones = [];
  for (const n of names) {
    const p = await newPlayerContext(browser);
    await joinAs(p.page, code, n);
    phones.push({ ...p, name: n });
  }
  for (const n of names) await expect(host.page.getByText(n, { exact: true }).first()).toBeVisible();
  return { host, phones };
}

test("charades typed: a teammate types the word and the TV shows who got it", async ({ browser }) => {
  const { host, phones } = await room(browser, ["Ali", "Sara", "Omar", "Lina"]);
  await host.page.getByRole("tab", { name: "Charades" }).click();
  await host.page.getByRole("button", { name: "Typed on phones" }).click();
  await host.page.getByRole("button", { name: "Start game" }).click();
  await host.page.locator(".phase").getByRole("button", { name: "Start game" }).click();

  let actor = null, mate = null;
  for (const p of phones) {
    if (await p.page.locator(".word-card").waitFor({ timeout: 4000 }).then(() => true, () => false)) actor = p;
  }
  for (const p of phones) {
    if (p !== actor && await p.page.getByPlaceholder("Type your guess").count()) mate = p;
  }
  expect(actor).not.toBeNull();
  expect(mate).not.toBeNull();
  const word = (await actor.page.locator(".word-card strong").textContent()).trim();
  await mate.page.getByPlaceholder("Type your guess").fill(word);
  await mate.page.getByRole("button", { name: "Send guess" }).click();
  await expect(host.page.getByText(`${mate.name} got it: ${word}`)).toBeVisible();

  for (const c of [host, ...phones]) await c.context.close();
});

test("who am I typed: ask a question, answer No on the phone, then a wrong typed guess", async ({ browser }) => {
  const { host, phones } = await room(browser, ["Ali", "Sara", "Omar"]);
  const [ali, sara] = phones;
  await host.page.getByRole("tab", { name: "Who am I" }).click();
  await host.page.getByRole("button", { name: "Typed on phones" }).click();
  await host.page.getByRole("button", { name: "Start game" }).click();

  await ali.page.getByLabel("Ask who?").selectOption({ label: "Sara" });
  await ali.page.getByLabel("e.g. Am I something in the house?").fill("Am I an animal?");
  await ali.page.getByRole("button", { name: "Send question" }).click();
  await expect(sara.page.getByText("Ali asks: Am I an animal?")).toBeVisible();
  await sara.page.getByRole("button", { name: "No", exact: true }).click();
  await expect(host.page.locator(".card-row", { hasText: "Ali asked Sara: Am I an animal?" })).toContainText("No");

  await ali.page.getByRole("button", { name: /I know/ }).click();
  await ali.page.getByPlaceholder("e.g. Cat").fill("zzzz");
  await ali.page.getByRole("button", { name: "Send guess" }).click();
  await expect(host.page.getByText(/Ali guessed wrong: zzzz/)).toBeVisible();

  for (const c of [host, ...phones]) await c.context.close();
});
