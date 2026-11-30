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
    // Sign-ups are limited per IP before any password work (SEC-004).
    if (await reserveAttempt(env, [`reg:ip:${clientIp(request)}`], REGISTER_LIMIT)) return json({ error: "too_many_attempts" }, 429);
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
    const keys = [`u:${username}`, `ip:${clientIp(request)}`];
    // Every attempt is counted before any password work, so parallel guesses cannot all pass the check (SEC-003).
    if (await reserveAttempt(env, keys, LOGIN_LIMIT)) return json({ error: "too_many_attempts" }, 429);
    const user = await env.DB.prepare("SELECT id, username, display_name AS displayName, password_hash AS hash, password_salt AS salt FROM users WHERE lower(username) = ?")
      .bind(username).first<{ id: string; username: string; displayName: string; hash: string | null; salt: string | null }>();
    // Unknown user and wrong password take the same path and the same time (SEC-005).
    const password = body?.password ?? "";
    let correct = false;
    if (user?.hash && user.salt) {
      correct = await verifyPassword(password, user.hash, user.salt);
    } else {
      const dummy = await dummyHash();
      await verifyPassword(password, dummy.hash, dummy.salt);
    }
    if (!user || !correct) return json({ error: "wrong_credentials" }, 401);
    // A success undoes only its own attempt; it does not reset the counters (SEC-015).
    await refundAttempt(env, keys);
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
    // both values are needed: with only the ID, the user would be sent to Google and then fail at the callback (OPS-011)
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return json({ error: "google_not_configured" }, 503);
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
    if (!code || !state || !cookieState || !sameText(state, cookieState)) return json({ error: "bad_state" }, 400);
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
    // The one-time OAuth state cookie is cleared as soon as it is used (SEC-011).
    const headers = new Headers({ location: "/" });
    headers.append("set-cookie", sessionCookie(token));
    headers.append("set-cookie", "pingo_oauth=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0");
    return new Response(null, { status: 302, headers });
  }

  return json({ error: "not_found" }, 404);
}

// Rate limits. Each attempt is counted when it arrives (one atomic statement per key), and a refused attempt
// stays counted. A sign-in that succeeds gives back only its own count.
const LOGIN_LIMIT = { max: 5, windowMs: 15 * 60 * 1000 };
const REGISTER_LIMIT = { max: 10, windowMs: 60 * 60 * 1000 };

function clientIp(request: Request): string {
  return request.headers.get("cf-connecting-ip") ?? "unknown";
}

// Counts one attempt against each key. Returns true when any key is over its limit.
async function reserveAttempt(env: AccountEnv, keys: string[], limit: { max: number; windowMs: number }): Promise<boolean> {
  const now = Date.now();
  let over = false;
  for (const key of keys) {
    const row = await env.DB.prepare(`INSERT INTO login_attempts (key, fails, window_start) VALUES (?, 1, ?)
      ON CONFLICT(key) DO UPDATE SET
        fails = CASE WHEN ? - window_start < ? THEN fails + 1 ELSE 1 END,
        window_start = CASE WHEN ? - window_start < ? THEN window_start ELSE ? END
      RETURNING fails`)
      .bind(key, now, now, limit.windowMs, now, limit.windowMs, now).first<{ fails: number }>();
    if (row && row.fails > limit.max) over = true;
  }
  return over;
}

// Gives back the one count that a successful sign-in reserved. Never resets the counter.
async function refundAttempt(env: AccountEnv, keys: string[]): Promise<void> {
  for (const key of keys) {
    await env.DB.prepare("UPDATE login_attempts SET fails = fails - 1 WHERE key = ? AND fails > 0").bind(key).run();
  }
}

// Compares two strings in time that depends only on their length (SEC-011: OAuth state).
function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// A throwaway hash, computed once, so a missing user costs the same PBKDF2 work as a wrong password (SEC-005).
let dummy: Promise<{ hash: string; salt: string }> | null = null;
function dummyHash(): Promise<{ hash: string; salt: string }> {
  dummy ??= hashPassword("not-a-real-password-0");
  return dummy;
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
