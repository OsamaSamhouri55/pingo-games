import { clearCookie, hashPassword, hashToken, newSessionToken, sessionCookie, SESSION_DAYS, tokenFromCookie, validPassword, validUsername, verifyPassword } from "./auth";

// Account routes: /api/auth/*. Passwords are hashed; sessions are HTTP-only cookies whose tokens are stored hashed.

export interface AccountEnv { DB: D1Database; GOOGLE_CLIENT_ID?: string; GOOGLE_CLIENT_SECRET?: string; PUBLIC_ORIGIN?: string }

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

async function startSession(env: AccountEnv, userId: string): Promise<string> {
  // PERF-011: expired rows are dead weight; clear them whenever a session starts.
  await env.DB.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(Math.floor(Date.now() / 1000)).run();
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
    // PERF-005: read the caller's links (indexed), not every saved game.
    const { results } = await env.DB.prepare(
      "SELECT s.id, s.game, s.ended_at AS endedAt, s.standings_json AS standings FROM saved_game_players m JOIN saved_games s ON s.id = m.game_id WHERE m.user_id = ? ORDER BY m.ended_at DESC LIMIT 10")
      .bind(user.id).all<{ id: string; game: string; endedAt: number | null; standings: string | null }>();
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
    await env.DB.batch([
      env.DB.prepare("UPDATE saved_games SET players_json = ? WHERE id = ?").bind(JSON.stringify(next), body.id),
      env.DB.prepare("DELETE FROM saved_game_players WHERE user_id = ? AND game_id = ?").bind(user.id, body.id),
    ]);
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
    const body = (await request.json().catch(() => null)) as { username?: string; password?: string; displayName?: string } | null;
    const username = body?.username?.trim() ?? "";
    const password = body?.password ?? "";
    const displayName = (body?.displayName?.trim() || username).slice(0, 20);
    if (!validUsername(username)) return json({ error: "bad_username" }, 400);
    if (!validPassword(password)) return json({ error: "bad_password" }, 400);
    // usernames are case-insensitive: "Dina" and "dina" are the same account
    const taken = await env.DB.prepare("SELECT id FROM users WHERE username = ? COLLATE NOCASE").bind(username).first<{ id: string }>();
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
    const keys = [`u:${username}`, `ip:${request.headers.get("cf-connecting-ip") ?? "unknown"}`];
    if (await isLocked(env, keys)) return json({ error: "too_many_attempts" }, 429);
    const user = await env.DB.prepare("SELECT id, username, display_name AS displayName, password_hash AS hash, password_salt AS salt FROM users WHERE username = ? COLLATE NOCASE")
      .bind(username).first<{ id: string; username: string; displayName: string; hash: string | null; salt: string | null }>();
    // same answer whether the username or the password is wrong
    if (!user || !user.hash || !user.salt || !(await verifyPassword(body?.password ?? "", user.hash, user.salt))) {
      await recordFailure(env, keys);
      return json({ error: "wrong_credentials" }, 401);
    }
    await clearFailures(env, keys);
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

async function isLocked(env: AccountEnv, keys: string[]): Promise<boolean> {
  const now = Date.now();
  for (const key of keys) {
    const row = await env.DB.prepare("SELECT fails, window_start AS start FROM login_attempts WHERE key = ?").bind(key).first<{ fails: number; start: number }>();
    if (row && now - row.start < WINDOW_MS && row.fails >= MAX_FAILS) return true;
  }
  return false;
}

async function recordFailure(env: AccountEnv, keys: string[]): Promise<void> {
  const now = Date.now();
  // PERF-010: windows that have already expired reset to zero anyway, so drop them. Keeps the table bounded.
  await env.DB.prepare("DELETE FROM login_attempts WHERE window_start < ?").bind(now - WINDOW_MS).run();
  for (const key of keys) {
    await env.DB.prepare(`INSERT INTO login_attempts (key, fails, window_start) VALUES (?, 1, ?)
      ON CONFLICT(key) DO UPDATE SET
        fails = CASE WHEN ? - window_start < ? THEN fails + 1 ELSE 1 END,
        window_start = CASE WHEN ? - window_start < ? THEN window_start ELSE ? END`)
      .bind(key, now, now, WINDOW_MS, now, WINDOW_MS, now).run();
  }
}

async function clearFailures(env: AccountEnv, keys: string[]): Promise<void> {
  for (const key of keys) await env.DB.prepare("DELETE FROM login_attempts WHERE key = ?").bind(key).run();
}

// Delete my data: removes the account, its sessions and its seen-question records. Finished games stay in the history
// for the other players, but the link to this account is removed (the name stays, the account does not).
async function deleteAccount(env: AccountEnv, userId: string): Promise<void> {
  // PERF-005: find this player's games through the indexed link table, not a LIKE scan of every saved game.
  const games = await env.DB.prepare("SELECT s.id, s.players_json AS players FROM saved_game_players m JOIN saved_games s ON s.id = m.game_id WHERE m.user_id = ?")
    .bind(userId).all<{ id: string; players: string }>();
  for (const g of games.results) {
    const players = (JSON.parse(g.players) as { name: string; userId: string | null }[])
      .map((p) => (p.userId === userId ? { ...p, userId: null } : p));
    await env.DB.prepare("UPDATE saved_games SET players_json = ? WHERE id = ?").bind(JSON.stringify(players), g.id).run();
  }
  await env.DB.batch([
    env.DB.prepare("DELETE FROM seen_questions WHERE user_id = ?").bind(userId),
    env.DB.prepare("DELETE FROM saved_game_players WHERE user_id = ?").bind(userId),
    env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(userId),
    env.DB.prepare("DELETE FROM users WHERE id = ?").bind(userId),
  ]);
}
