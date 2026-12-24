import { PROTOCOL_VERSION, RoomCode } from "@pingo/shared";
export { Room } from "./room";
export { LoginLimiter } from "./login-limiter";
import { currentUser, handleAccount, pruneExpiredSessions } from "./accounts";
import { reserveAttempt } from "./login-limiter";
import { jsonError } from "./errors";

export interface Env {
  ROOM: DurableObjectNamespace;
  LIMITER: DurableObjectNamespace;
  SIGNUP_PER_ADDRESS_PER_HOUR?: string;
  DB: D1Database;
  ADMIN_PIN?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  PUBLIC_ORIGIN?: string;
  // Salts the hash of a seat id in the usage events (usage-events.ts). Set with `wrangler secret put USAGE_SALT`.
  USAGE_SALT?: string;
  // The commit this Worker was deployed from (set by the deploy workflow, OPS-012).
  RELEASE?: string;
}

async function route(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  // www.pingoapp.me sends everyone to the main domain, keeping the path and query.
  if (url.hostname === "www.pingoapp.me") {
    return Response.redirect(`https://pingoapp.me${url.pathname}${url.search}`, 301);
  }

  const account = await handleAccount(request, env, url);
  if (account) return account;

  // GET /api/health: liveness, with each check reported by name. D1 must answer, and a Room must answer (OPS-012).
  // A failed check is a 503 JSON answer, never a bare 500.
  if (url.pathname === "/api/health") {
    let d1ok = false;
    try {
      const row = await env.DB.prepare("SELECT 1 AS ok").first<{ ok: number }>();
      d1ok = row?.ok === 1;
    } catch {
      d1ok = false;
    }
    let roomOk = false;
    try {
      // "__health__" is not a valid room code (codes are four characters, no underscore), so no real room is touched.
      const res = await env.ROOM.get(env.ROOM.idFromName("__health__")).fetch(new Request("https://room/health"));
      roomOk = res.ok;
    } catch {
      roomOk = false;
    }
    const ok = d1ok && roomOk;
    return Response.json(
      { ok, service: "pingo", protocol: PROTOCOL_VERSION, release: env.RELEASE ?? "unknown", at: Date.now(), checks: { d1: d1ok ? "ok" : "fail", room: roomOk ? "ok" : "fail" } },
      { status: ok ? 200 : 503 },
    );
  }

  // GET /ws/:code — WebSocket into a room's Durable Object.
  // Does a room with this code exist? (used by the join-with-code screen; signed-out guests can check too, QA-015)
  const exists = url.pathname.match(/^\/api\/rooms\/([A-Za-z0-9]{4})$/);
  if (exists && request.method === "GET") {
    const code = RoomCode.safeParse(exists[1].toUpperCase());
    if (!code.success) return jsonError("bad_room_code", 400);
    const me = await currentUser(env, request);
    // SEC-007: a code check is limited to 30 a minute, per account when signed in and per address when signed out (QA-015).
    // A guest socket can already be opened with a code, so this answer reveals nothing new; the limit slows guessing.
    const limitKey = me ? `roomcheck:${me.id}` : `roomcheck-ip:${request.headers.get("cf-connecting-ip") ?? "unknown"}`;
    if (!(await reserveAttempt(env, [limitKey], { max: 30, windowMs: 60_000 }))) return jsonError("too_many_attempts", 429);
    return env.ROOM.get(env.ROOM.idFromName(code.data)).fetch(new Request("https://room/exists"));
  }
  const match = url.pathname.match(/^\/ws\/([A-Za-z0-9]{4})$/);
  if (match) {
    // The protocol version travels to the room, which refuses a client newer than itself (OPS-005).
    const v = url.searchParams.get("v");
    const code = RoomCode.safeParse(match[1].toUpperCase());
    if (!code.success) return jsonError("bad_room_code", 400);
    // Only this site may open a room socket. A browser always sends Origin on a WebSocket; a request without one is not a browser (SEC-011).
    // The check applies to the live site (an https origin). Local development goes through the Vite proxy, which rewrites Origin,
    // so a plain http origin is not checked there.
    const origin = request.headers.get("origin");
    const live = !env.PUBLIC_ORIGIN || env.PUBLIC_ORIGIN.startsWith("https://");
    if (live && origin && origin !== env.PUBLIC_ORIGIN) return jsonError("forbidden_origin", 403);
    // Guests can play (PLAN section 2): without a session the room gets no account id, and their guest token is their seat.
    // Any x-user-id the client sent is dropped first, so only the Worker's own session check can set it (BIZ-001, SEC-012).
    const user = await currentUser(env, request);
    const id = env.ROOM.idFromName(code.data);
    const headers = new Headers(request.headers);
    headers.set("x-room-code", code.data);
    headers.set("x-protocol", String(v ?? 1));
    headers.delete("x-user-id");
    if (user) headers.set("x-user-id", user.id);
    return env.ROOM.get(id).fetch(new Request(request, { headers }));
  }

  // Unknown API paths answer in JSON like every other API error (OPS-014).
  if (url.pathname.startsWith("/api/")) return jsonError("not_found", 404);
  return new Response("Not found", { status: 404 });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      return await route(request, env);
    } catch (err) {
      // Structured error log (OPS-003): no query string, names, usernames or tokens. Room codes are join credentials (OPS-030),
      // so a code in the path is logged as [code].
      const requestId = crypto.randomUUID();
      console.error(JSON.stringify({
        level: "error",
        event: "unhandled_error",
        requestId,
        method: request.method,
        path: new URL(request.url).pathname.replace(/\/(ws|rooms|join|host)\/[A-Za-z0-9]{4}(?=\/|$)/g, "/$1/[code]"),
        error: err instanceof Error ? err.name : "unknown",
      }));
      return jsonError("server_error", 500);
    }
  },

  // Daily cleanup (OPS-009): sessions past their expiry are deleted, so they do not pile up when nobody signs in.
  async scheduled(_event: ScheduledController, env: Env): Promise<void> {
    await pruneExpiredSessions(env, Math.floor(Date.now() / 1000));
  },
} satisfies ExportedHandler<Env>;
