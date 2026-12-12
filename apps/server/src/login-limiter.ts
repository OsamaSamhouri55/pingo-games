// The attempt limiter (SEC-003, OPS-018, QA-007). Each key has its own counter in a Durable Object, so an attempt costs no
// D1 write. Requests to one object run one at a time, so parallel attempts share the count. A counter (and a reset marker)
// deletes itself when its window ends, so no personal data stays past the window (BIZ-004).

export interface Counter { fails: number; windowStart: number; windowMs: number }
export interface Limit { max: number; windowMs: number }

export const SIGN_IN: Limit = { max: 5, windowMs: 15 * 60 * 1000 };
export const SIGN_UP_PER_ADDRESS: Limit = { max: 50, windowMs: 60 * 60 * 1000 };
// SEC-016: a username-wide backstop. Counts wrong sign-ins to one username from every address, so guessing that
// rotates addresses still stops. Set well above what one owner typing a password would ever need.
export const SIGN_IN_USERNAME: Limit = { max: 20, windowMs: 15 * 60 * 1000 };
// BIZ-020: the owner PIN for unlocking. PLAN section 4: a 10-minute lock after 5 wrong attempts from one address.
export const ADMIN_PIN_LIMIT: Limit = { max: 5, windowMs: 10 * 60 * 1000 };
// SEC-021: wrong owner PINs from every address together. Above the per-address limit, so one address cannot use it
// alone, but it stops a guess that rotates addresses. Correct PINs are never counted.
export const ADMIN_PIN_GLOBAL_LIMIT: Limit = { max: 50, windowMs: 60 * 60 * 1000 };

// One attempt at time `now`, counted first. Over the limit when the window holds more than `max` attempts. Counts from
// before `since` (an owner unlock) are ignored. A count started in the same millisecond as the unlock is also ignored:
// that was the race that made the owner-unlock test fail now and then.
export function applyAttempt(c: Counter | undefined, now: number, limit: Limit, since = 0): { counter: Counter; locked: boolean } {
  const live = c && c.windowStart > since && now - c.windowStart < limit.windowMs ? c : undefined;
  const counter: Counter = live
    ? { fails: live.fails + 1, windowStart: live.windowStart, windowMs: limit.windowMs }
    : { fails: 1, windowStart: now, windowMs: limit.windowMs };
  return { counter, locked: counter.fails > limit.max };
}

// The Durable Object. POST /reserve counts an attempt; POST /clear forgets the count; POST /reset marks a sign-in lock
// as reset now (an owner unlock); GET /since reads that mark. The alarm deletes everything once the window has passed.
export class LoginLimiter {
  constructor(private state: DurableObjectState) {}

  async fetch(request: Request): Promise<Response> {
    const path = new URL(request.url).pathname;
    const now = Date.now();
    if (path === "/reserve") {
      const body = (await request.json()) as Limit & { since?: number };
      const limit: Limit = { max: body.max, windowMs: body.windowMs };
      const { counter, locked } = applyAttempt(await this.state.storage.get<Counter>("c"), now, limit, body.since ?? 0);
      await this.state.storage.put("c", counter);
      await this.state.storage.setAlarm(counter.windowStart + counter.windowMs);
      return Response.json({ locked });
    }
    // BIZ-020: reads the lock without counting an attempt, so a correct owner PIN is never counted against the limit.
    if (path === "/peek") {
      const body = (await request.json()) as Limit & { since?: number };
      const c = await this.state.storage.get<Counter>("c");
      const live = !!c && c.windowStart > (body.since ?? 0) && now - c.windowStart < body.windowMs;
      return Response.json({ locked: live && c!.fails > body.max });
    }
    if (path === "/clear") {
      await this.state.storage.delete("c");
      return Response.json({ ok: true });
    }
    if (path === "/reset") {
      await this.state.storage.put("since", now);
      await this.state.storage.setAlarm(now + SIGN_IN.windowMs);
      return Response.json({ ok: true });
    }
    if (path === "/since") {
      return Response.json({ since: (await this.state.storage.get<number>("since")) ?? 0 });
    }
    return new Response("not found", { status: 404 });
  }

  // Everything in this object is counting data for one key: it is removed when its window has passed.
  async alarm(): Promise<void> {
    await this.state.storage.deleteAll();
  }
}

export interface LimiterEnv { LIMITER: DurableObjectNamespace }

const stub = (env: LimiterEnv, key: string) => env.LIMITER.get(env.LIMITER.idFromName(key));
const post = (path: string, body?: unknown) =>
  new Request(`https://limiter${path}`, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) });

// Counts this attempt under every key, then reports whether any key is over its limit. Every key is counted even when
// one is locked, so the counters stay in step. `since` ignores counts from before an owner unlock.
export async function reserveAttempt(env: LimiterEnv, keys: string[], limit: Limit = SIGN_IN, since = 0): Promise<boolean> {
  let allowed = true;
  for (const key of keys) {
    const res = await stub(env, key).fetch(post("/reserve", { ...limit, since }));
    const { locked } = (await res.json()) as { locked: boolean };
    if (locked) allowed = false;
  }
  return allowed;
}

// True when any key is locked now. Counts nothing.
export async function isLocked(env: LimiterEnv, keys: string[], limit: Limit = SIGN_IN, since = 0): Promise<boolean> {
  for (const key of keys) {
    const res = await stub(env, key).fetch(post("/peek", { ...limit, since }));
    if (((await res.json()) as { locked: boolean }).locked) return true;
  }
  return false;
}

export async function clearFailures(env: LimiterEnv, keys: string[]): Promise<void> {
  for (const key of keys) await stub(env, key).fetch(post("/clear"));
}

// The owner unlock: sign-in locks on this username from any address stop counting before now.
export async function resetLock(env: LimiterEnv, username: string): Promise<void> {
  await stub(env, `ulock:${username}`).fetch(post("/reset"));
}

export async function lockSince(env: LimiterEnv, username: string): Promise<number> {
  const res = await stub(env, `ulock:${username}`).fetch(new Request("https://limiter/since"));
  return ((await res.json()) as { since: number }).since;
}
