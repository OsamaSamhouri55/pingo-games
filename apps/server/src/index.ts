import { PROTOCOL_VERSION, RoomCode } from "@pingo/shared";
export { Room } from "./room";
export { LoginLimiter } from "./login-limiter";
import { currentUser, handleAccount } from "./accounts";
import { reserveAttempt } from "./login-limiter";

export interface Env {
  ROOM: DurableObjectNamespace;
  LIMITER: DurableObjectNamespace;
  SIGNUP_PER_ADDRESS_PER_HOUR?: string;
  DB: D1Database;
  ADMIN_PIN?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  PUBLIC_ORIGIN?: string;
  // The commit this Worker was deployed from (set by the deploy workflow, OPS-012).
  RELEASE?: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    // www.pingoapp.me sends everyone to the main domain, keeping the path and query.
    if (url.hostname === "www.pingoapp.me") {
      return Response.redirect(`https://pingoapp.me${url.pathname}${url.search}`, 301);
    }

    const account = await handleAccount(request, env, url);
    if (account) return account;

    // GET /api/health — liveness and D1 connectivity. A D1 failure is a 503, not a bare 500 (OPS-012).
    if (url.pathname === "/api/health") {
      try {
        const row = await env.DB.prepare("SELECT 1 AS ok").first<{ ok: number }>();
        return Response.json({ ok: row?.ok === 1, service: "pingo", protocol: PROTOCOL_VERSION, release: env.RELEASE ?? "unknown", at: Date.now() }, { status: row?.ok === 1 ? 200 : 503 });
      } catch {
        return Response.json({ ok: false, service: "pingo", protocol: PROTOCOL_VERSION, release: env.RELEASE ?? "unknown", at: Date.now() }, { status: 503 });
      }
    }

    // GET /ws/:code — WebSocket into a room's Durable Object.
    // Does a room with this code exist? (signed-in players only, used by the join-with-code screen)
    const exists = url.pathname.match(/^\/api\/rooms\/([A-Za-z0-9]{4})$/);
    if (exists && request.method === "GET") {
      const code = RoomCode.safeParse(exists[1].toUpperCase());
      if (!code.success) return Response.json({ error: "bad_room_code" }, { status: 400 });
      const me = await currentUser(env, request);
      if (!me) return Response.json({ error: "login_required" }, { status: 401 });
      // SEC-007: a code check is limited per account (30 a minute), so codes cannot be tried quickly.
      if (!(await reserveAttempt(env, [`roomcheck:${me.id}`], { max: 30, windowMs: 60_000 }))) return Response.json({ error: "too_many_attempts" }, { status: 429 });
      return env.ROOM.get(env.ROOM.idFromName(code.data)).fetch(new Request("https://room/exists"));
    }
    const match = url.pathname.match(/^\/ws\/([A-Za-z0-9]{4})$/);
    if (match) {
      // A client newer than this Worker is refused, so it reconnects after the Worker is updated (OPS-003).
      const v = url.searchParams.get("v");
      if (v !== null && Number(v) > PROTOCOL_VERSION) return Response.json({ error: "upgrade_required", protocol: PROTOCOL_VERSION }, { status: 426 });
      const code = RoomCode.safeParse(match[1].toUpperCase());
      if (!code.success) return Response.json({ error: "bad_room_code" }, { status: 400 });
      // Only this site may open a room socket. A browser always sends Origin on a WebSocket; a request without one is not a browser (SEC-011).
      // The check applies to the live site (an https origin). Local development goes through the Vite proxy, which rewrites Origin,
      // so a plain http origin is not checked there.
      const origin = request.headers.get("origin");
      const live = !env.PUBLIC_ORIGIN || env.PUBLIC_ORIGIN.startsWith("https://");
      if (live && origin && origin !== "https://pingoapp.me" && origin !== env.PUBLIC_ORIGIN) return Response.json({ error: "forbidden_origin" }, { status: 403 });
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
    if (url.pathname.startsWith("/api/")) return Response.json({ error: "not_found" }, { status: 404 });
    return new Response("Not found", { status: 404 });
  },

  // Daily cleanup (OPS-009): sessions past their expiry are deleted, so they do not pile up when nobody signs in.
  async scheduled(_event: ScheduledController, env: Env): Promise<void> {
    await env.DB.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(Math.floor(Date.now() / 1000)).run();
  },
} satisfies ExportedHandler<Env>;
