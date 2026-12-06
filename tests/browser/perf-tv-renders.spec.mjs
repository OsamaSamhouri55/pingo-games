import { test, expect } from "@playwright/test";
import { newPlayerContext, openHostRoom, joinAs } from "./helpers.mjs";

// PERF-014: how often the TV re-renders. A React DevTools hook counts commits on the TV page (React dev build).
// This is a measurement: it prints the numbers and fails only if the TV renders far more than once a second when idle,
// or more than a few times for one buzz.
const COUNTER = () => {
  window.__commits = 0;
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
    isDisabled: false, supportsFiber: true, renderers: new Map(),
    inject() { return 1; }, checkDCE() {}, onScheduleFiberRoot() {}, onCommitFiberUnmount() {},
    onCommitFiberRoot() { window.__commits++; }, on() {}, off() {}, emit() {},
  };
};

test("TV renders: idle rate during a timed round and renders per buzz", async ({ browser }) => {
  const host = await newPlayerContext(browser);
  await host.context.addInitScript(COUNTER);
  // Server messages the TV receives, by type, so a commit can be matched to a message.
  const frames = [];
  host.page.on("websocket", (ws) => ws.on("framereceived", (e) => { try { frames.push(JSON.parse(e.payload).type); } catch { frames.push("binary"); } }));
  const code = await openHostRoom(host.page);
  const names = ["Ali", "Sara", "Omar", "Lina"];
  const phones = [];
  for (const n of names) {
    const p = await newPlayerContext(browser);
    await joinAs(p.page, code, n);
    phones.push(p);
  }
  for (const n of names) await expect(host.page.getByText(n, { exact: true }).first()).toBeVisible();

  await host.page.locator('[data-game="seenJeem"]').click();
  await host.page.getByRole("button", { name: "Start game" }).click();
  for (const p of phones) await expect(p.page.getByRole("button", { name: "BUZZ!" })).toBeVisible({ timeout: 15000 });
  // Let the TV settle after the round starts.
  await host.page.waitForTimeout(1500);

  // Idle: the question timer is running, nobody touches anything.
  const idleStart = await host.page.evaluate(() => window.__commits);
  const t0 = Date.now();
  await host.page.waitForTimeout(5000);
  const idleCommits = (await host.page.evaluate(() => window.__commits)) - idleStart;
  const idleSeconds = (Date.now() - t0) / 1000;

  // One buzz: one action from one phone.
  await host.page.waitForTimeout(500);
  const beforeBuzz = await host.page.evaluate(() => window.__commits);
  const framesBefore = frames.length;
  await phones[0].page.getByRole("button", { name: "BUZZ!" }).click();
  await expect(host.page.getByText("Ali buzzed first")).toBeVisible();
  await host.page.waitForTimeout(800);
  const buzzCommits = (await host.page.evaluate(() => window.__commits)) - beforeBuzz;
  console.log(`PERF-014 messages for one buzz: ${JSON.stringify(frames.slice(framesBefore))}`);

  console.log(`PERF-014 idle: ${idleCommits} TV commits in ${idleSeconds.toFixed(1)} s (${(idleCommits / idleSeconds).toFixed(2)}/s)`);
  console.log(`PERF-014 one buzz: ${buzzCommits} TV commits`);

  expect(idleCommits / idleSeconds).toBeLessThan(2);
  expect(buzzCommits).toBeLessThanOrEqual(4);
  for (const c of [host, ...phones]) await c.context.close();
});
