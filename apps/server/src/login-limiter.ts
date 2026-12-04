// The failed sign-in limiter (SEC-003, OPS-018). Each key (a username, an IP address, an admin caller) has a counter in
// its own Durable Object, so a failed attempt costs no D1 write. Requests to one object run one at a time, so parallel
// guesses share the count.

export const MAX_FAILS = 5;
export const WINDOW_MS = 15 * 60 * 1000;

export interface Counter { fails: number; windowStart: number }

// One attempt at time `now`. The attempt is counted first; it is over the limit when the window holds more than MAX_FAILS.
export function applyAttempt(c: Counter | undefined, now: number): { counter: Counter; locked: boolean } {
  const inWindow = !!c && now - c.windowStart < WINDOW_MS;
  const counter: Counter = inWindow ? { fails: c!.fails + 1, windowStart: c!.windowStart } : { fails: 1, windowStart: now };
  return { counter, locked: counter.fails > MAX_FAILS };
}

// The Durable Object. POST /reserve counts one attempt and says whether it is locked; POST /clear forgets the count.
export class LoginLimiter {
  constructor(private state: DurableObjectState) {}

  async fetch(request: Request): Promise<Response> {
    const path = new URL(request.url).pathname;
    if (path === "/reserve") {
      const { counter, locked } = applyAttempt(await this.state.storage.get<Counter>("c"), Date.now());
      await this.state.storage.put("c", counter);
      return Response.json({ locked });
    }
    if (path === "/clear") {
      await this.state.storage.delete("c");
      return Response.json({ ok: true });
    }
    return new Response("not found", { status: 404 });
  }
}

export interface LimiterEnv { LIMITER: DurableObjectNamespace }

const stub = (env: LimiterEnv, key: string) => env.LIMITER.get(env.LIMITER.idFromName(key));

// Counts this attempt under every key, then reports whether any key is over the limit. Every key is counted even when
// one is already locked, so the counters stay in step.
export async function reserveAttempt(env: LimiterEnv, keys: string[]): Promise<boolean> {
  let allowed = true;
  for (const key of keys) {
    const res = await stub(env, key).fetch(new Request("https://limiter/reserve", { method: "POST" }));
    const { locked } = (await res.json()) as { locked: boolean };
    if (locked) allowed = false;
  }
  return allowed;
}

export async function clearFailures(env: LimiterEnv, keys: string[]): Promise<void> {
  for (const key of keys) await stub(env, key).fetch(new Request("https://limiter/clear", { method: "POST" }));
}
