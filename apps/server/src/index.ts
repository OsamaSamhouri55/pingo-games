import { RoomCode } from "@pingo/shared";
export { Room } from "./room";
import { currentUser, handleAccount } from "./accounts";
import { jsonError } from "./http";

export interface Env {
  ROOM: DurableObjectNamespace;
  DB: D1Database;
  ADMIN_PIN?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  PUBLIC_ORIGIN?: string;
}

async function route(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  // www.pingoapp.me sends everyone to the main domain, keeping the path and query.
  if (url.hostname === "www.pingoapp.me") {
    return Response.redirect(`https://pingoapp.me${url.pathname}${url.search}`, 301);
  }

  const account = await handleAccount(request, env, url);
  if (account) return account;

  // GET /api/health — liveness and D1 connectivity.
  if (url.pathname === "/api/health") {
    const row = await env.DB.prepare("SELECT 1 AS ok").first<{ ok: number }>();
    return Response.json({ ok: row?.ok === 1, service: "pingo", at: Date.now() });
  }

  // GET /api/rooms/:code — does a room with this code exist? (signed-in players only, used by the join-with-code screen)
  const exists = url.pathname.match(/^\/api\/rooms\/([A-Za-z0-9]{4})$/);
  if (exists && request.method === "GET") {
    const code = RoomCode.safeParse(exists[1].toUpperCase());
    if (!code.success) return jsonError(400, "bad_room_code");
    if (!(await currentUser(env, request))) return Response.json({ error: "login_required" }, { status: 401 });
    return env.ROOM.get(env.ROOM.idFromName(code.data)).fetch(new Request("https://room/exists"));
  }
  // GET /ws/:code — WebSocket into a room's Durable Object.
  const match = url.pathname.match(/^\/ws\/([A-Za-z0-9]{4})$/);
  if (match) {
    const code = RoomCode.safeParse(match[1].toUpperCase());
    if (!code.success) return jsonError(400, "bad_room_code");
    // Playing requires login: the room only accepts connections from a logged-in player.
    const user = await currentUser(env, request);
    if (!user) return Response.json({ error: "login_required" }, { status: 401 });
    const id = env.ROOM.idFromName(code.data);
    const headers = new Headers(request.headers);
    headers.set("x-room-code", code.data);
    headers.set("x-user-id", user.id);
    return env.ROOM.get(id).fetch(new Request(request, { headers }));
  }

  return jsonError(404, "not_found");
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      return await route(request, env);
    } catch (err) {
      // Structured error log (OPS-003): no query string, names, usernames or tokens. The path has no personal data.
      const requestId = crypto.randomUUID();
      console.error(JSON.stringify({
        level: "error",
        event: "unhandled_error",
        requestId,
        method: request.method,
        path: new URL(request.url).pathname,
        error: err instanceof Error ? err.name : "unknown",
      }));
      return jsonError(500, "server_error");
    }
  },
} satisfies ExportedHandler<Env>;
