// The Letters board on a narrow phone scrolls sideways (A11Y-007). The side that hides squares fades out, so the player
// can see the board goes on. The fade follows the scroll, goes when the board fits (a wider screen, the TV), and covers
// nothing: a tap on a faded square still reaches it, and a tapped or focused square slides clear of the fade.
import { test, expect } from "@playwright/test";
import { newPlayerContext, openHostRoom } from "./helpers.mjs";

async function joinAt(browser, code, name, width) {
  const p = await newPlayerContext(browser);
  await p.page.setViewportSize({ width, height: 844 });
  await p.page.goto(`/join/${code}`);
  await expect(p.page.getByText("Connected", { exact: true })).toBeVisible();
  await p.page.getByLabel("Your name").fill(name);
  await p.page.getByRole("button", { name: "Join", exact: true }).click();
  return p;
}

const scrollTo = (grid, where) =>
  grid.evaluate((el, w) => {
    const max = el.scrollWidth - el.clientWidth;
    // The board is RTL, so scrollLeft runs from 0 at its start down to -max at its end.
    el.scrollTo({ left: w === "end" ? -max : w === "middle" ? -Math.round(max / 2) : 0, behavior: "instant" });
  }, where);

test("the Letters board fades the side that hides squares, only while it is too wide for the screen", async ({ browser }) => {
  const host = await newPlayerContext(browser);
  const code = await openHostRoom(host.page);
  const ali = await joinAt(browser, code, "Ali", 390);
  const sara = await joinAt(browser, code, "Sara", 390);
  await expect(host.page.getByText("Sara", { exact: true }).first()).toBeVisible();
  await host.page.locator('[data-game="letters"]').click();
  await host.page.getByRole("button", { name: "Start game" }).click();

  let mover = null;
  for (const p of [ali, sara]) {
    if (await p.page.getByText("Letters · your turn").waitFor({ timeout: 6000 }).then(() => true, () => false)) { mover = p; break; }
  }
  expect(mover).not.toBeNull();
  const other = mover === ali ? sara : ali;

  const grid = mover.page.locator(".lt-grid");
  // At the start of an RTL board the hidden squares are on the left.
  await expect(grid).toHaveAttribute("data-scroll", "left");
  expect(await grid.evaluate((el) => getComputedStyle(el).maskImage || getComputedStyle(el).webkitMaskImage)).toContain("gradient");
  await scrollTo(grid, "middle");
  await expect(grid).toHaveAttribute("data-scroll", "left right");
  await scrollTo(grid, "end");
  await expect(grid).toHaveAttribute("data-scroll", "right");
  await scrollTo(grid, "start");
  await expect(grid).toHaveAttribute("data-scroll", "left");

  // Keyboard focus on a faded square (row 9, column 13) brings it clear of the fade too, through the matching scroll padding.
  const fade = await grid.evaluate((el) => Math.min(40, el.clientWidth * 0.12));
  const gbox = await grid.boundingBox();
  const focused = mover.page.locator(".lt-grid button").nth(8 * 15 + 12);
  expect((await focused.boundingBox()).x).toBeLessThan(gbox.x + 30);
  await focused.focus();
  await expect.poll(async () => (await focused.boundingBox()).x - gbox.x).toBeGreaterThanOrEqual(fade - 1);
  await scrollTo(grid, "start");
  await expect(grid).toHaveAttribute("data-scroll", "left");

  // A real tap at the faded left edge (row 8, column 13) places the picked tile there: the fade is a mask, not a layer.
  // The square then slides fully clear of the fade, so the new tile is easy to see.
  await mover.page.locator(".lt-tile").nth(0).click();
  const square = mover.page.locator(".lt-grid button").nth(7 * 15 + 12);
  const before = await square.boundingBox();
  expect(before.x).toBeLessThan(gbox.x + 30);
  await mover.page.mouse.click(Math.max(before.x + before.width / 2, gbox.x + 4), before.y + before.height / 2);
  await expect(square).not.toHaveText("");
  await expect.poll(async () => (await square.boundingBox()).x - gbox.x).toBeGreaterThanOrEqual(fade - 1);

  // When the board fits, there is no fade: the other phone turned into a tablet, and the TV.
  const otherGrid = other.page.locator(".lt-grid");
  await expect(otherGrid).toHaveAttribute("data-scroll", "left");
  await other.page.setViewportSize({ width: 768, height: 1024 });
  await expect(otherGrid).not.toHaveAttribute("data-scroll", /.*/);
  const tvGrid = host.page.locator(".lt-grid");
  await tvGrid.waitFor();
  await expect(tvGrid).not.toHaveAttribute("data-scroll", /.*/);

  for (const c of [host, ali, sara]) await c.context.close();
});
