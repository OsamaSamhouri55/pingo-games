// Test double for the LIMITER Durable Object namespace (OPS-018). It runs the real LoginLimiter class over in-memory
// storage, one object per name, and runs that object's requests one after another, as Durable Objects do.
import { LoginLimiter } from "../login-limiter";

export function fakeLimiter() {
  const stores = new Map<string, Map<string, unknown>>();
  const queues = new Map<string, Promise<unknown>>();
  const storageFor = (name: string) => {
    let m = stores.get(name);
    if (!m) { m = new Map(); stores.set(name, m); }
    return {
      get: async (k: string) => m.get(k),
      put: async (o: Record<string, unknown> | string, v?: unknown) => {
        if (typeof o === "string") m.set(o, v);
        else for (const [k, val] of Object.entries(o)) m.set(k, val);
      },
      delete: async (k: string) => m.delete(k),
      deleteAll: async () => m.clear(),
      setAlarm: async () => {},
      deleteAlarm: async () => {},
    };
  };
  const LIMITER = {
    idFromName: (name: string) => name,
    get: (name: string) => {
      const inst = new LoginLimiter({ storage: storageFor(name) } as never);
      return {
        fetch: (req: Request) => {
          const run = (queues.get(name) ?? Promise.resolve()).then(() => inst.fetch(req));
          queues.set(name, run.catch(() => undefined));
          return run;
        },
      };
    },
  };
  // The counter a name holds (the storage key "c"), if any: tests check which keys are counted.
  const counters = {
    has: (name: string) => stores.get(name)?.has("c") ?? false,
    get: (name: string) => stores.get(name)?.get("c") as { fails: number; windowStart: number } | undefined,
  };
  return { LIMITER: LIMITER as unknown as DurableObjectNamespace, counters };
}
