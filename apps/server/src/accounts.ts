import { clearCookie, hashPassword, hashToken, newSessionToken, sessionCookie, SESSION_DAYS, tokenFromCookie, validPassword, validUsername, verifyPassword } from "./auth";

// Account routes: /api/auth/*. Passwords are hashed; sessions are HTTP-only cookies whose tokens are stored hashed.

export interface AccountEnv { DB: D1Database; GOOGLE_CLIENT_ID?: string; GOOGLE_CLIENT_SECRET?: string; PUBLIC_ORIGIN?: string }

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

async function startSession(env: AccountEnv, userId: string): Promise<string> {
  const token = newSessionToken();
  const expires = Math.floor(Date.now() / 1000) + SESSION_DAYS * 86400;
  await env.DB.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").bind(await hashToken(token), userId, expires).run();
  return token;
}

// The logged-in user for a request, or null.
export async function currentUser(env: AccountEnv, request: Request): Promise<{ id: string; displayName: string; username: string | null } | null> {
  const token = tokenFromCookie(request.headers.get("cookie"));
  if (!token) return null;
  const row = await env.DB.prepare(
    "SELECT u.id, u.display_name AS displayName, u.username FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?",
  ).bind(await hashToken(token), Math.floor(Date.now() / 1000)).first<{ id: string; displayName: string; username: string | null }>();
  return row ?? null;
}

export async function handleAccount(request: Request, env: AccountEnv, url: URL): Promise<Response | null> {
  if (url.pathname === "/api/account/games" && request.method === "GET") {
    const user = await currentUser(env, request);
    if (!user) return json({ error: "not_logged_in" }, 401);
    const { results } = await env.DB.prepare(
      "SELECT id, game, ended_at AS endedAt, standings_json AS standings FROM saved_games WHERE players_json LIKE ? ORDER BY ended_at DESC LIMIT 10")
      .bind(`%"userId":"${user.id}"%`).all<{ id: string; game: string; endedAt: number | null; standings: string | null }>();
    return json(results.map((r) => ({ id: r.id, game: r.game, endedAt: r.endedAt, standings: r.standings ? JSON.parse(r.standings) : null })));
  }
  // Removes one saved game from the caller's history only: their entry is unlinked, and the other players keep theirs.
  if (url.pathname === "/api/account/games/remove" && request.method === "POST") {
    const user = await currentUser(env, request);
    if (!user) return json({ error: "not_logged_in" }, 401);
    const body = (await request.json().catch(() => null)) as { id?: string } | null;
    if (!body || typeof body.id !== "string") return json({ error: "bad_request" }, 400);
    const row = await env.DB.prepare("SELECT players_json AS players FROM saved_games WHERE id = ?")
      .bind(body.id).first<{ players: string }>();
    if (!row) return json({ error: "not_found" }, 404);
    const players = JSON.parse(row.players) as { name: string; userId: string | null }[];
    if (!players.some((p) => p.userId === user.id)) return json({ error: "not_found" }, 404);
    const next = players.map((p) => (p.userId === user.id ? { ...p, userId: null } : p));
    await env.DB.prepare("UPDATE saved_games SET players_json = ? WHERE id = ?").bind(JSON.stringify(next), body.id).run();
    return json({ ok: true });
  }
  if (url.pathname === "/api/account/delete" && request.method === "POST") {
    const user = await currentUser(env, request);
    if (!user) return json({ error: "not_logged_in" }, 401);
    const body = (await request.json().catch(() => null)) as { confirm?: string } | null;
    if (body?.confirm !== "DELETE") return json({ error: "confirm_required" }, 400);
    await deleteAccount(env, user.id);
    return json({ ok: true }, 200, { "set-cookie": clearCookie() });
  }
  if (!url.pathname.startsWith("/api/auth/")) return null;
  const path = url.pathname;

  if (path === "/api/auth/register" && request.method === "POST") {
    // Registrations are counted per address before any other work, so a script cannot create accounts in bulk.
    const regIp = request.headers.get("cf-connecting-ip") ?? "unknown";
    if ((await reserveAttempt(env, `reg:ip:${regIp}`, REGISTER_WINDOW_MS)) > REGISTER_MAX) return json({ error: "too_many_attempts" }, 429);
    const body = (await request.json().catch(() => null)) as { username?: string; password?: string; displayName?: string } | null;
    const username = body?.username?.trim() ?? "";
    const password = body?.password ?? "";
    const displayName = (body?.displayName?.trim() || username).slice(0, 20);
    if (!validUsername(username)) return json({ error: "bad_username" }, 400);
    if (!validPassword(password)) return json({ error: "bad_password" }, 400);
    // usernames are case-insensitive: "Dina" and "dina" are the same account
    const taken = await env.DB.prepare("SELECT id FROM users WHERE lower(username) = ?").bind(username.toLowerCase()).first<{ id: string }>();
    if (taken) return json({ error: "username_taken" }, 409);
    const { hash, salt } = await hashPassword(password);
    const id = crypto.randomUUID();
    try {
      await env.DB.prepare("INSERT INTO users (id, username, display_name, password_hash, password_salt) VALUES (?, ?, ?, ?, ?)")
        .bind(id, username, displayName, hash, salt).run();
    } catch (e) {
      // only a clash on the username is "taken"; any other database fault is a server error
      if (String(e).includes("UNIQUE")) return json({ error: "username_taken" }, 409);
      return json({ error: "server_error" }, 500);
    }
    const token = await startSession(env, id);
    return json({ id, username, displayName }, 201, { "set-cookie": sessionCookie(token) });
  }

  if (path === "/api/auth/login" && request.method === "POST") {
    const body = (await request.json().catch(() => null)) as { username?: string; password?: string } | null;
    const username = (body?.username ?? "").trim().toLowerCase();
    const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
    // Every attempt is counted before any password work, so parallel guesses share one counter.
    const pairKey = `ua:${username}|${ip}`;
    const pairCount = await reserveAttempt(env, pairKey, WINDOW_MS);
    const ipCount = await reserveAttempt(env, `ip:${ip}`, WINDOW_MS);
    const userCount = await reserveAttempt(env, `u:${username}`, WINDOW_MS);
    // Hard limits: this username from this address, and this address for any username. Refused with no password work.
    if (pairCount > MAX_FAILS || ipCount > MAX_FAILS) return json({ error: "too_many_attempts" }, 429);
    const user = await env.DB.prepare("SELECT id, username, display_name AS displayName, password_hash AS hash, password_salt AS salt FROM users WHERE lower(username) = ?")
      .bind(username).first<{ id: string; username: string; displayName: string; hash: string | null; salt: string | null }>();
    // One PBKDF2 on every path, so an unknown username is not faster to refuse than a wrong password.
    const credential = user?.hash && user.salt ? { hash: user.hash, salt: user.salt } : await dummyCredential();
    const passwordOk = await verifyPassword(body?.password ?? "", credential.hash, credential.salt);
    // same answer whether the username or the password is wrong
    if (!user || !user.hash || !user.salt || !passwordOk) {
      // A locked username refuses wrong passwords only. A correct password still signs in (checked above), so
      // an attacker cannot lock the owner out from another address.
      if (userCount > MAX_FAILS) return json({ error: "too_many_attempts" }, 429);
      return json({ error: "wrong_credentials" }, 401);
    }
    // A success clears this username's counters. The per-IP counter stays, so one account cannot reset it.
    await clearFailures(env, [`u:${username}`, pairKey]);
    const token = await startSession(env, user.id);
    return json({ id: user.id, username: user.username, displayName: user.displayName }, 200, { "set-cookie": sessionCookie(token) });
  }

  if (path === "/api/auth/logout" && request.method === "POST") {
    const token = tokenFromCookie(request.headers.get("cookie"));
    if (token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await hashToken(token)).run();
    return json({ ok: true }, 200, { "set-cookie": clearCookie() });
  }

  if (path === "/api/auth/me" && request.method === "GET") {
    const user = await currentUser(env, request);
    return user ? json(user) : json({ error: "not_logged_in" }, 401);
  }

  // Google sign-in. Needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET (set as secrets once the owner creates them).
  if (path === "/api/auth/google" && request.method === "GET") {
    if (!env.GOOGLE_CLIENT_ID) return json({ error: "google_not_configured" }, 503);
    const state = newSessionToken();
    const redirect = `${env.PUBLIC_ORIGIN ?? url.origin}/api/auth/google/callback`;
    const params = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: redirect, response_type: "code", scope: "openid profile", state });
    return new Response(null, { status: 302, headers: { location: `https://accounts.google.com/o/oauth2/v2/auth?${params}`, "set-cookie": `pingo_oauth=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600` } });
  }

  if (path === "/api/auth/google/callback" && request.method === "GET") {
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return json({ error: "google_not_configured" }, 503);
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    const cookieState = request.headers.get("cookie")?.match(/pingo_oauth=([0-9a-f]{64})/)?.[1];
    if (!code || !state || state !== cookieState) return json({ error: "bad_state" }, 400);
    const redirect = `${env.PUBLIC_ORIGIN ?? url.origin}/api/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: redirect, grant_type: "authorization_code" }),
    });
    if (!tokenRes.ok) return json({ error: "google_exchange_failed" }, 502);
    const { access_token } = (await tokenRes.json()) as { access_token: string };
    const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { authorization: `Bearer ${access_token}` } });
    const info = (await infoRes.json().catch(() => null)) as { sub?: string; name?: string } | null;
    // no Google id means no account: never create one with an empty id
    if (!infoRes.ok || !info?.sub) return json({ error: "google_userinfo_failed" }, 502);
    let user = await env.DB.prepare("SELECT id FROM users WHERE google_sub = ?").bind(info.sub).first<{ id: string }>();
    if (!user) {
      const id = crypto.randomUUID();
      await env.DB.prepare("INSERT INTO users (id, display_name, google_sub) VALUES (?, ?, ?)").bind(id, (info.name ?? "Player").slice(0, 20), info.sub).run();
      user = { id };
    }
    const token = await startSession(env, user.id);
    return new Response(null, { status: 302, headers: { location: "/", "set-cookie": sessionCookie(token) } });
  }

  return json({ error: "not_found" }, 404);
}

// Login rate limit: after MAX_FAILS failed sign-ins for a username or an IP within WINDOW_MS, sign-ins are refused until the window passes.
const MAX_FAILS = 5;
const WINDOW_MS = 15 * 60 * 1000;
// Sign-ups from one address: 10 an hour. Taken usernames still answer 409 (accepted: see the threat model).
// A fixed credential for unknown usernames: computed once, then reused. Its salt is fixed, so it costs the same as a real check.
let dummy: Promise<{ hash: string; salt: string }> | undefined;
function dummyCredential(): Promise<{ hash: string; salt: string }> {
  dummy ??= hashPassword("dummy-password-1", "00112233445566778899aabbccddeeff");
  return dummy;
}
const REGISTER_MAX = 10;
const REGISTER_WINDOW_MS = 60 * 60 * 1000;

// Counts one attempt under `key` and returns the count after it. One statement, so two parallel attempts cannot both read
// the same old count. Called before the password is checked.
async function reserveAttempt(env: AccountEnv, key: string, windowMs: number): Promise<number> {
  const now = Date.now();
  const row = await env.DB.prepare(`INSERT INTO login_attempts (key, fails, window_start) VALUES (?, 1, ?)
    ON CONFLICT(key) DO UPDATE SET
      fails = CASE WHEN ? - window_start < ? THEN fails + 1 ELSE 1 END,
      window_start = CASE WHEN ? - window_start < ? THEN window_start ELSE ? END
    RETURNING fails`)
    .bind(key, now, now, windowMs, now, windowMs, now).first<{ fails: number }>();
  return row?.fails ?? 0;
}

async function clearFailures(env: AccountEnv, keys: string[]): Promise<void> {
  for (const key of keys) await env.DB.prepare("DELETE FROM login_attempts WHERE key = ?").bind(key).run();
}

// Delete my data: removes the account, its sessions and its seen-question records. Finished games stay in the history
// for the other players, but the link to this account is removed (the name stays, the account does not).
async function deleteAccount(env: AccountEnv, userId: string): Promise<void> {
  const games = await env.DB.prepare("SELECT id, players_json AS players FROM saved_games WHERE players_json LIKE ?")
    .bind(`%"userId":"${userId}"%`).all<{ id: string; players: string }>();
  for (const g of games.results) {
    const players = (JSON.parse(g.players) as { name: string; userId: string | null }[])
      .map((p) => (p.userId === userId ? { ...p, userId: null } : p));
    await env.DB.prepare("UPDATE saved_games SET players_json = ? WHERE id = ?").bind(JSON.stringify(players), g.id).run();
  }
  await env.DB.batch([
    env.DB.prepare("DELETE FROM seen_questions WHERE user_id = ?").bind(userId),
    env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(userId),
    env.DB.prepare("DELETE FROM users WHERE id = ?").bind(userId),
  ]);
}
