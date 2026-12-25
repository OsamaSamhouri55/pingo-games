import { test, expect } from "@playwright/test";
import { newPlayerContext, openHostRoom } from "./helpers.mjs";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const randomCode = () => Array.from({ length: 4 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join("");

// Join with a code: an unknown code shows the wrong-code state; a real room's code opens the room.
test("join with code: wrong code, then a real room", async ({ browser }) => {
  const host = await newPlayerContext(browser);
  const code = await openHostRoom(host.page);
  await expect(host.page.getByText(/of 20 players/)).toBeVisible();

  const phone = await newPlayerContext(browser);
  await phone.page.goto("/join");
  await expect(phone.page.getByRole("heading", { name: "Type the code on the screen" })).toBeVisible();
  const join = phone.page.getByRole("button", { name: "Join" });
  await expect(join).toBeDisabled();

  let unknown = randomCode();
  while (unknown === code) unknown = randomCode();
  await phone.page.getByLabel("Enter the room code").fill(unknown);
  await join.click();
  await expect(phone.page.getByText("That room no longer exists, or the code is wrong")).toBeVisible();

  await phone.page.getByRole("button", { name: "Try again" }).click();
  await phone.page.getByLabel("Enter the room code").fill(code);
  await phone.page.getByRole("button", { name: "Join" }).click();
  // The typed code adds ?via=code (usage events), so the path is checked without the query.
  await expect(phone.page).toHaveURL(new RegExp(`/join/${code}(\\?via=code)?$`));
  await expect(phone.page.getByLabel("Your name")).toBeVisible();

  for (const c of [host, phone]) await c.context.close();
});
