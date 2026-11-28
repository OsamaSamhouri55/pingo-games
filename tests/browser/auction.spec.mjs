import { test, expect } from "@playwright/test";
import { newPlayerContext, openHostRoom, joinAs } from "./helpers.mjs";

// Auction: one phone bids, the other withdraws, so the card sells early; the winner sees the card's value.
test("auction: a bid wins the prize card once the others withdraw", async ({ browser }) => {
  const host = await newPlayerContext(browser);
  const code = await openHostRoom(host.page);
  const ali = await newPlayerContext(browser);
  await joinAs(ali.page, code, "Ali");
  const sara = await newPlayerContext(browser);
  await joinAs(sara.page, code, "Sara");
  await expect(host.page.getByText("Sara", { exact: true }).first()).toBeVisible();

  await host.page.getByRole("tab", { name: "Auction" }).click();
  await host.page.getByRole("button", { name: "Start game" }).click();
  await expect(host.page.getByText("No bids yet")).toBeVisible();

  // Ali bids 5 (the first quick amount); the TV shows the top bid but never the card's value.
  await expect(ali.page.getByText("Value hidden until you win it")).toBeVisible();
  await ali.page.getByRole("button", { name: "Bid", exact: true }).click();
  await expect(host.page.getByText("Top bid: Ali")).toBeVisible();
  await expect(ali.page.getByText("You have the top bid: 5 coins")).toBeVisible();

  // Sara withdraws: nobody else can bid, so the card is sold to Ali.
  await sara.page.getByRole("button", { name: "Withdraw" }).click();
  await expect(host.page.getByText("Ali won the prize card for 5 coins")).toBeVisible();
  await expect(ali.page.getByText("The prize card is yours")).toBeVisible();
  await expect(ali.page.getByText("You paid 5 coins · balance 95")).toBeVisible();
  await expect(ali.page.getByText(/\d+ points/)).toBeVisible();

  for (const c of [host, ali, sara]) await c.context.close();
});
