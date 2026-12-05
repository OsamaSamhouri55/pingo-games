import { PROTOCOL_VERSION, type ServerMessage } from "@pingo/shared";

export type Status = "connecting" | "open" | "closed";

export interface RoomConnection {
  send(msg: object): void;
  close(): void;
}

const PING = JSON.stringify({ type: "ping" }); // answered by the server runtime without waking the room
const HEARTBEAT_MS = 25_000;
const PONG_TIMEOUT_MS = 5_000;

// Connects to a room and keeps exactly one live socket (PLAN section 4: reconnect to the same seat).
// - reconnects with backoff when the socket closes
// - when the phone wakes up or the network returns, checks the socket really works
// - a heartbeat finds "half-open" sockets (common after a phone sleeps) and replaces them
export function connectRoom(
  base: string,
  roomCode: string,
  onMessage: (msg: ServerMessage) => void,
  onStatus: (s: Status) => void,
  onOpen: () => void,
): RoomConnection {
  let ws: WebSocket | null = null;
  let closedByUser = false;
  let attempt = 0;
  let retryTimer: number | undefined;
  let pongTimer: number | undefined;

  const detach = (socket: WebSocket) => {
    socket.onopen = socket.onmessage = socket.onclose = socket.onerror = null;
    try { socket.close(); } catch { /* already closed */ }
  };

  const open = () => {
    window.clearTimeout(retryTimer);
    window.clearTimeout(pongTimer);
    if (ws) detach(ws);
    onStatus("connecting");
    const socket = new WebSocket(`${base}/ws/${roomCode}?v=${PROTOCOL_VERSION}`);
    ws = socket;
    socket.onopen = () => {
      attempt = 0;
      onStatus("open");
      onOpen();
    };
    socket.onmessage = (e) => {
      const msg = JSON.parse(e.data) as ServerMessage;
      if (msg.type === "pong") { window.clearTimeout(pongTimer); return; }
      onMessage(msg);
    };
    socket.onclose = () => {
      if (ws !== socket) return;
      onStatus("closed");
      if (closedByUser) return;
      const delay = Math.min(1000 * 2 ** attempt, 8000);
      attempt += 1;
      retryTimer = window.setTimeout(open, delay);
    };
  };

  const check = () => {
    if (closedByUser) return;
    if (!ws || ws.readyState === WebSocket.CLOSING || ws.readyState === WebSocket.CLOSED) return open();
    if (ws.readyState !== WebSocket.OPEN) return; // still connecting
    ws.send(PING);
    window.clearTimeout(pongTimer);
    pongTimer = window.setTimeout(open, PONG_TIMEOUT_MS); // no answer: the socket is dead
  };
  const onVisible = () => { if (document.visibilityState === "visible") check(); };

  window.addEventListener("online", check);
  document.addEventListener("visibilitychange", onVisible);
  const heartbeat = window.setInterval(check, HEARTBEAT_MS);
  open();

  return {
    send(msg) {
      if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
    },
    close() {
      closedByUser = true;
      window.clearTimeout(retryTimer);
      window.clearTimeout(pongTimer);
      window.clearInterval(heartbeat);
      window.removeEventListener("online", check);
      document.removeEventListener("visibilitychange", onVisible);
      if (ws) detach(ws);
      ws = null;
    },
  };
}

export function wsBase(): string {
  return import.meta.env.VITE_WS_BASE || `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}`;
}
