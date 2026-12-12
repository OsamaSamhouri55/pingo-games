// The WebSocket edge of the room (ADR 0003, step 3): accepting a socket, its attachment, sending frames, and who is online.
// The Room still builds each socket's view and decides who gets what; this file only moves frames.
import { PROTOCOL_VERSION, RELOAD_CLOSE_CODE, type ServerMessage } from "@pingo/shared";

export const OPEN = 1; // WebSocket.readyState OPEN

// drawSeq: the last drawing stroke this socket was sent (PERF-004). Absent until a drawing is sent.
export interface Attachment { playerId: string | null; screen?: boolean; userId?: string | null; screenToken?: string | null; proto?: number; drawSeq?: number }

export function send(ws: WebSocket, msg: ServerMessage): void {
  sendFrame(ws, JSON.stringify(msg));
}

export function sendFrame(ws: WebSocket, frame: string): void {
  try { ws.send(frame); } catch { /* socket closing */ }
}

// Is this id connected on any socket other than `except`? A phone that reconnects can have
// its old socket close after the new one joined; that must not mark it offline.
export function isConnected(state: DurableObjectState, id: string | null, except?: WebSocket): boolean {
  if (!id) return false;
  return state.getWebSockets().some((peer) => {
    if (peer === except || peer.readyState !== OPEN) return false;
    const a = peer.deserializeAttachment() as Attachment | null;
    return a?.playerId === id || (!!a?.screen && a.screenToken === id);
  });
}

// OPS-005: this client is newer than the server. Accept, then close with 4426 so the client reloads for the new Worker.
export function refuseNewerClient(): Response {
  const refused = new WebSocketPair();
  const [refusedClient, refusedServer] = Object.values(refused);
  refusedServer.accept();
  refusedServer.close(RELOAD_CLOSE_CODE, "reload_required");
  return new Response(null, { status: 101, webSocket: refusedClient });
}

// Accepts a socket for the room. It has no player yet: the join message gives it one.
export function acceptSocket(state: DurableObjectState, request: Request): Response {
  const pair = new WebSocketPair();
  const [client, server] = Object.values(pair);
  state.acceptWebSocket(server);
  server.serializeAttachment({ playerId: null, userId: request.headers.get("x-user-id"), proto: Number(request.headers.get("x-protocol") ?? 1) } satisfies Attachment);
  return new Response(null, { status: 101, webSocket: client });
}
