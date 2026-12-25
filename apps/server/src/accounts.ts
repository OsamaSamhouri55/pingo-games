import { jsonError } from "./errors";
import { MAX_NAME } from "@pingo/shared";
import { ADMIN_PIN_GLOBAL_LIMIT, ADMIN_PIN_LIMIT, clearFailures, isLocked, lockSince, reserveAttempt, resetLock, SIGN_IN, SIGN_IN_USERNAME, SIGN_UP_PER_ADDRESS } from "./login-limiter";
import { PBKDF2_ITERATIONS, clearCookie, hashPassword, hashToken, newSessionToken, normaliseUsername, sessionCookie, SESSION_DAYS, tokenFromCookie, validPassword, validUsername, verifyPassword } from "./auth";
import { accountUsageHash } from "./usage-events";

// Account routes: /api/auth/*. Passwords are hashed; sessions are HTTP-only cookies whose tokens are stored hashed.

// SEC-021: the owner PIN needs at least this many characters before unlock works.
const ADMIN_PIN_MIN_LENGTH = 10;
// SEC-021: the key that counts wrong owner PINs from every address together.
const ADMIN_ALL_KEY = "adm:all";

export interface AccountEnv { DB: D1Database; LIMITER: DurableObjectNamespace; SIGNUP_PER_ADDRESS_PER_HOUR?: string; ROOM?: DurableObjectNamespace; ADMIN_PIN?: string; GOOGLE_CLIENT_ID?: string; GOOGLE_CLIENT_SECRET?: string; PUBLIC_ORIGIN?: string; USAGE_SALT?: string }

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

// PERF-022: the daily cleanup removes expired sessions in batches, so one run is never one long write. A run deletes at most
// batch x maxBatches rows; anything left is removed by the next run.
export async function pruneExpiredSessions(env: { DB: D1Database }, nowSec: number, batch = 1000, maxBatches = 50): Promise<void> {
  for (let i = 0; i < maxBatches; i++) {
    await env.DB.prepare("DELETE FROM sessions WHERE token_hash IN (SELECT token_hash FROM sessions WHERE expires_at < ? LIMIT ?)").bind(nowSec, batch).run();
    const left = await env.DB.prepare("SELECT COUNT(*) AS n FROM sessions WHERE expires_at < ?").bind(nowSec).first<{ n: number }>();
    if (!left || left.n === 0) return;
  }
}

// Removes a few expired sessions and stale failed-sign-in rows. It runs on each sign-in, at most 50 rows per table,
// so the tables cannot grow without bound (ARCH-013).
async function pruneStale(env: AccountEnv): Promise<void> {
  const nowSec = Math.floor(Date.now() / 1000);
  // Failed sign-in counters are in the LIMITER Durable Object now (OPS-018), so only sessions are pruned here.
  await env.DB.prepare("DELETE FROM sessions WHERE token_hash IN (SELECT token_hash FROM sessions WHERE expires_at < ? LIMIT 50)").bind(nowSec).run();
}

async function startSession(env: AccountEnv, userId: string): Promise<string> {
  await pruneStale(env);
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
    if (!user) return jsonError("not_logged_in", 401);
    // Pages of 10, newest first. `before` is the end time of the last game shown; the next page is older games (BIZ-011, OPS-016).
    const before = Number(url.searchParams.get("before"));
    const cursor = Number.isFinite(before) && before > 0 ? before : Number.MAX_SAFE_INTEGER;
    const { results } = await env.DB.prepare(
      `SELECT sg.id, sg.game, sg.ended_at AS endedAt, sg.standings_json AS standings
       FROM saved_games sg JOIN saved_game_players p ON p.saved_game_id = sg.id
       WHERE p.user_id = ? AND sg.ended_at < ? ORDER BY sg.ended_at DESC LIMIT 10`)
      .bind(user.id, cursor).all<{ id: string; game: string; endedAt: number | null; standings: string | null }>();
    return json(results.map((r) => ({ id: r.id, game: r.game, endedAt: r.endedAt, standings: r.standings ? JSON.parse(r.standings) : null })));
  }
  // Removes one saved game from the caller's history only: their entry is unlinked, and the other players keep theirs.
  if (url.pathname === "/api/account/games/remove" && request.method === "POST") {
    const user = await currentUser(env, request);
    if (!user) return jsonError("not_logged_in", 401);
    const body = (await request.json().catch(() => null)) as { id?: string } | null;
    if (!body || typeof body.id !== "string") return jsonError("bad_request", 400);
    const mine = await env.DB.prepare("SELECT 1 AS yes FROM saved_game_players WHERE saved_game_id = ? AND user_id = ?")
      .bind(body.id, user.id).first<{ yes: number }>();
    if (!mine) return jsonError("not_found", 404);
    const row = await env.DB.prepare("SELECT players_json AS players FROM saved_games WHERE id = ?").bind(body.id).first<{ players: string }>();
    const players = row ? (JSON.parse(row.players) as { name: string; userId: string | null }[]) : [];
    const next = players.map((p) => (p.userId === user.id ? { ...p, userId: null } : p));
    await env.DB.batch([
      env.DB.prepare("UPDATE saved_game_players SET user_id = NULL WHERE saved_game_id = ? AND user_id = ?").bind(body.id, user.id),
      env.DB.prepare("UPDATE saved_games SET players_json = ? WHERE id = ?").bind(JSON.stringify(next), body.id),
    ]);
    return json({ ok: true });
  }
  if (url.pathname === "/api/account/delete" && request.method === "POST") {
    const user = await currentUser(env, request);
    if (!user) return jsonError("not_logged_in", 401);
    const body = (await request.json().catch(() => null)) as { confirm?: string } | null;
    if (body?.confirm !== "DELETE") return jsonError("confirm_required", 400);
    await deleteAccount(env, user.id, user.username);
    return json({ ok: true }, 200, { "set-cookie": clearCookie() });
  }
  // Owner unlock (BIZ-002): clears the sign-in lock on a username. Needs the admin PIN (the ADMIN_PIN Worker secret).
  // Wrong PINs count against the caller's IP with the same limit as sign-ins, so the PIN cannot be guessed.
  if (url.pathname === "/api/admin/unlock" && request.method === "POST") {
    if (!env.ADMIN_PIN) return jsonError("admin_not_configured", 503);
    // SEC-021: a short PIN can be guessed across addresses, so unlock stays off until the secret has at least 10 characters.
    if (env.ADMIN_PIN.length < ADMIN_PIN_MIN_LENGTH) return jsonError("admin_pin_too_short", 503);
    const adminKeys = [`adm:ip:${request.headers.get("cf-connecting-ip") ?? "unknown"}`];
    // BIZ-020 (PLAN section 4): 5 wrong PINs from one address lock it for 10 minutes. A correct PIN is never counted.
    // SEC-021: the same wrong PINs also count across all addresses, with a higher limit.
    if (await isLocked(env, adminKeys, ADMIN_PIN_LIMIT) || (await isLocked(env, [ADMIN_ALL_KEY], ADMIN_PIN_GLOBAL_LIMIT))) {
      return jsonError("too_many_attempts", 429);
    }
    const body = (await request.json().catch(() => null)) as { username?: string; pin?: string } | null;
    if (!body?.pin || !sameText(body.pin, env.ADMIN_PIN)) {
      // Both counters are updated even when one is over its limit, so neither drifts from the real count.
      const addressOk = await reserveAttempt(env, adminKeys, ADMIN_PIN_LIMIT);
      const allOk = await reserveAttempt(env, [ADMIN_ALL_KEY], ADMIN_PIN_GLOBAL_LIMIT);
      if (!addressOk || !allOk) return jsonError("too_many_attempts", 429);
      return jsonError("wrong_pin", 403);
    }
    const username = (body.username ?? "").trim().toLowerCase();
    await resetLock(env, username);
    await clearFailures(env, adminKeys);
    return json({ ok: true, username });
  }

  if (!url.pathname.startsWith("/api/auth/")) return null;
  const path = url.pathname;

  if (path === "/api/auth/register" && request.method === "POST") {
    // 50 new accounts an hour per address by default (QA-007). The browser suite runs from one address, so its server raises it.
    const signUps = { ...SIGN_UP_PER_ADDRESS, max: Number(env.SIGNUP_PER_ADDRESS_PER_HOUR) || SIGN_UP_PER_ADDRESS.max };
    if (!(await reserveAttempt(env, [`reg:ip:${request.headers.get("cf-connecting-ip") ?? "unknown"}`], signUps))) {
      return jsonError("too_many_attempts", 429);
    }
    const body = (await request.json().catch(() => null)) as { username?: string; password?: string; displayName?: string } | null;
    const username = body?.username?.trim() ?? "";
    const password = body?.password ?? "";
    const displayName = truncateName(body?.displayName?.trim() || username);
    if (!validUsername(username)) return jsonError("bad_username", 400);
    if (!validPassword(password)) return jsonError("bad_password", 400);
    const { hash, salt, iterations } = await hashPassword(password);
    const id = crypto.randomUUID();
    try {
      await env.DB.prepare("INSERT INTO users (id, username, display_name, password_hash, password_salt, password_iterations) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(id, username, displayName, hash, salt, iterations).run();
    } catch (e) {
      // only a clash on the username is "taken"; any other database fault is a server error
      if (String(e).includes("UNIQUE")) return jsonError("username_taken", 409);
      return jsonError("server_error", 500);
    }
    const token = await startSession(env, id);
    return json({ id, username, displayName }, 201, { "set-cookie": sessionCookie(token) });
  }

  if (path === "/api/auth/login" && request.method === "POST") {
    const body = (await request.json().catch(() => null)) as { username?: string; password?: string } | null;
    const username = normaliseUsername(body?.username ?? "");
    // A lock is per username and address (QA-007): one stranger's guesses from one network do not lock the owner elsewhere.
    const keys = [`ua:${username}|ip:${request.headers.get("cf-connecting-ip") ?? "unknown"}`];
    // Reserve this attempt before checking the password, so parallel guesses share one counter (SEC-003).
    // SEC-016: the username-wide backstop counts every wrong or right attempt on this username from any address. It is not
    // cleared on a good sign-in, so it stops guessing that rotates addresses; it expires with its window.
    const since = await lockSince(env, username);
    const pairAllowed = await reserveAttempt(env, keys, SIGN_IN, since);
    const usernameAllowed = await reserveAttempt(env, [`un:${username}`], SIGN_IN_USERNAME, since);
    if (!pairAllowed || !usernameAllowed) return jsonError("too_many_attempts", 429);
    const user = await env.DB.prepare("SELECT id, username, display_name AS displayName, password_hash AS hash, password_salt AS salt, password_iterations AS iterations FROM users WHERE username = ? COLLATE NOCASE")
      .bind(username).first<{ id: string; username: string; displayName: string; hash: string | null; salt: string | null; iterations: number | null }>();
    // same answer whether the username or the password is wrong
    if (!user || !user.hash || !user.salt) {
      // QA-005: an unknown username spends the same hashing time as a wrong password, so the reply cannot reveal which it was.
      await hashPassword(body?.password ?? "", DUMMY_SALT);
      return jsonError("wrong_credentials", 401);
    }
    if (!(await verifyPassword(body?.password ?? "", user.hash, user.salt, user.iterations ?? PBKDF2_ITERATIONS))) {
      return jsonError("wrong_credentials", 401);
    }
    // SEC-014: a hash made at a lower count is replaced with one at the current count, on a sign-in that proves the password.
    if ((user.iterations ?? PBKDF2_ITERATIONS) < PBKDF2_ITERATIONS) {
      const next = await hashPassword(body?.password ?? "");
      await env.DB.prepare("UPDATE users SET password_hash = ?, password_salt = ?, password_iterations = ? WHERE id = ?")
        .bind(next.hash, next.salt, next.iterations, user.id).run();
    }
    await clearFailures(env, keys);
    const token = await startSession(env, user.id);
    return json({ id: user.id, username: user.username, displayName: user.displayName }, 200, { "set-cookie": sessionCookie(token) });
  }

  if (path === "/api/auth/logout" && request.method === "POST") {
    const token = tokenFromCookie(request.headers.get("cookie"));
    // Sockets this account has open are closed: it is no longer signed in (SEC-006).
    const user = await currentUser(env, request);
    if (user && env.ROOM) {
      const rooms = await env.DB.prepare("SELECT room_code AS code FROM room_members WHERE user_id = ?").bind(user.id).all<{ code: string }>();
      for (const r of rooms.results ?? []) {
        try { await env.ROOM.get(env.ROOM.idFromName(r.code)).fetch(new Request("https://room/signout", { method: "POST", body: JSON.stringify({ userId: user.id }) })); }
        catch { /* an unreachable room closes its sockets when they next check in */ }
      }
    }
    if (token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await hashToken(token)).run();
    return json({ ok: true }, 200, { "set-cookie": clearCookie() });
  }

  if (path === "/api/auth/me" && request.method === "GET") {
    const user = await currentUser(env, request);
    return user ? json(user) : jsonError("not_logged_in", 401);
  }

  // Google sign-in. Needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET (set as secrets once the owner creates them).
  if (path === "/api/auth/google" && request.method === "GET") {
    // Both values are needed: with only the ID, the user would be sent to Google and then fail at the callback (OPS-011).
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return jsonError("google_not_configured", 503);
    const state = newSessionToken();
    const redirect = `${env.PUBLIC_ORIGIN ?? url.origin}/api/auth/google/callback`;
    const params = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: redirect, response_type: "code", scope: "openid profile", state });
    return new Response(null, { status: 302, headers: { location: `https://accounts.google.com/o/oauth2/v2/auth?${params}`, "set-cookie": `pingo_oauth=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600` } });
  }

  if (path === "/api/auth/google/callback" && request.method === "GET") {
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return jsonError("google_not_configured", 503);
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    const cookieState = request.headers.get("cookie")?.match(/pingo_oauth=([0-9a-f]{64})/)?.[1];
    if (!code || !state || state !== cookieState) return jsonError("bad_state", 400);
    const redirect = `${env.PUBLIC_ORIGIN ?? url.origin}/api/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: redirect, grant_type: "authorization_code" }),
    });
    if (!tokenRes.ok) return jsonError("google_exchange_failed", 502);
    const { access_token } = (await tokenRes.json()) as { access_token: string };
    const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { authorization: `Bearer ${access_token}` } });
    const info = (await infoRes.json().catch(() => null)) as { sub?: string; name?: string } | null;
    // no Google id means no account: never create one with an empty id (QA-004)
    if (!infoRes.ok || !info?.sub) return jsonError("google_userinfo_failed", 502);
    let user = await env.DB.prepare("SELECT id FROM users WHERE google_sub = ?").bind(info.sub).first<{ id: string }>();
    if (!user) {
      const id = crypto.randomUUID();
      await env.DB.prepare("INSERT INTO users (id, display_name, google_sub) VALUES (?, ?, ?)").bind(id, truncateName(info.name ?? "Player"), info.sub).run();
      user = { id };
    }
    const token = await startSession(env, user.id);
    // The state cookie is single-use: it is cleared once the sign-in completes (SEC-011).
    const headers = new Headers({ location: "/" });
    headers.append("set-cookie", sessionCookie(token));
    headers.append("set-cookie", "pingo_oauth=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0");
    return new Response(null, { status: 302, headers });
  }

  return jsonError("not_found", 404);
}

// A fixed salt for hashing an unknown user's password, so the sign-in time does not reveal whether the username exists (QA-005).
const DUMMY_SALT = "00".repeat(16);

// QA-017: cut a display name to MAX_NAME characters (code points), so an emoji at the cut is never split in half.
export function truncateName(name: string): string {
  return [...name].slice(0, MAX_NAME).join("");
}

// Constant-time comparison of two strings (the admin PIN).
function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}


// Delete my data: removes the account, its sessions and its seen-question records. Finished games stay in the history
// for the other players, but the link to this account is removed (the name stays, the account does not).
export async function deleteAccount(env: AccountEnv, userId: string, username: string | null): Promise<void> {
  // OPS-034: the whole deletion is one batch (one transaction on D1), so a failure leaves the account and its history as
  // they were. The rooms are told only after the batch succeeds. The room list is read first, because the batch removes it.
  const rooms = await env.DB.prepare("SELECT room_code AS code FROM room_members WHERE user_id = ?").bind(userId).all<{ code: string }>();
  // Usage events for this account go in the same batch, so they are removed with the account or not at all.
  const usageHash = await accountUsageHash(env.USAGE_SALT, userId);
  await env.DB.batch([
    ...(usageHash ? [env.DB.prepare("DELETE FROM usage_events WHERE player_hash = ?").bind(usageHash)] : []),
    // One statement rewrites every finished game the account played in (PERF-018: a loop of two queries per game went past
    // the Workers free limit of 50 subrequests for heavy accounts). Each player entry keeps its name; only the account's
    // userId becomes null, and players_json is rewritten to match, so an older Worker still reads the same history after a
    // rollback. It runs first, because it reads the seats that the next statement unlinks.
    env.DB.prepare(
      "UPDATE saved_games SET players_json = (SELECT json_group_array(json(CASE WHEN json_extract(p.value, '$.userId') = ? THEN json_set(p.value, '$.userId', NULL) ELSE p.value END)) FROM (SELECT value FROM json_each(saved_games.players_json) ORDER BY key) AS p) WHERE id IN (SELECT saved_game_id FROM saved_game_players WHERE user_id = ?)",
    ).bind(userId, userId),
    // Seats keep the game but lose the link, before the user row goes (foreign key).
    env.DB.prepare("UPDATE saved_game_players SET user_id = NULL WHERE user_id = ?").bind(userId),
    env.DB.prepare("DELETE FROM room_members WHERE user_id = ?").bind(userId),
    env.DB.prepare("DELETE FROM seen_games WHERE user_id = ?").bind(userId),
    // seen_questions is a legacy table with no writer and no foreign key (migration 0015, ARCH-036): it is kept.
    env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(userId),
    env.DB.prepare("DELETE FROM users WHERE id = ?").bind(userId),
  ]);
  // Tell each room the account joined to remove its player and close its sockets (OPS-008). A room that cannot be
  // reached keeps the id in its stored state until it expires after 12 hours idle.
  for (const r of rooms.results ?? []) {
    if (!env.ROOM) break;
    try {
      await env.ROOM.get(env.ROOM.idFromName(r.code)).fetch(new Request("https://room/forget", { method: "POST", body: JSON.stringify({ userId }) }));
    } catch { /* unreachable room: see the comment above */ }
  }
  // The failed sign-in counter for this username is personal data too: remove it with the account (BIZ-004, OPS-018).
  if (username) await resetLock(env, normaliseUsername(username));
}
