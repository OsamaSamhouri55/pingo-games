import { beforeEach, describe, expect, it, vi } from "vitest";
import * as auth from "./auth";
import { handleAccount } from "./accounts";
import { fakeLimiter } from "./security/limiter-fake";

// QA-005: an unknown username must spend the same hashing time as a wrong password, so the reply cannot reveal which
// usernames exist. Sign-in with an unknown username must hash the password against the dummy salt, and must return the
// same status and error as a wrong password.
vi.mock("./auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./auth")>();
  return { ...actual, hashPassword: vi.fn(actual.hashPassword) };
});

const DUMMY_SALT = "00".repeat(16);
const BASE = "https://pingoapp.me";

// A database stand-in that finds no user and no lock rows, which is all these sign-in paths read.
function emptyDb() {
  const statement = () => {
    const s = {
      bind: () => s,
      first: async () => null,
      all: async () => ({ results: [] }),
      run: async () => ({ success: true, results: [] }),
    };
    return s;
  };
  return { prepare: () => statement(), batch: async () => [] };
}

function signIn(username: string, password: string) {
  const env = { DB: emptyDb() as unknown as D1Database, LIMITER: fakeLimiter().LIMITER };
  const url = new URL("/api/auth/login", BASE);
  const req = new Request(url, {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": "203.0.113.7" },
    body: JSON.stringify({ username, password }),
  });
  return handleAccount(req, env as never, url);
}

describe("sign-in does not reveal which usernames exist (QA-005)", () => {
  beforeEach(() => {
    vi.mocked(auth.hashPassword).mockClear();
  });

  it("an unknown username is hashed against the dummy salt", async () => {
    await signIn("nobody_1", "secret123");
    expect(auth.hashPassword).toHaveBeenCalledWith("secret123", DUMMY_SALT);
  });

  it("an unknown username and a wrong password get the same status and error", async () => {
    const unknown = await signIn("nobody_1", "secret123");
    const wrong = await signIn("nobody_2", "secret123");
    expect(unknown?.status).toBe(401);
    expect(wrong?.status).toBe(401);
    expect(await unknown?.json()).toEqual(await wrong?.json());
  });
});
