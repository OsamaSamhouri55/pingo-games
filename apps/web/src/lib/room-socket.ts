import { PROTOCOL_VERSION, RELOAD_CLOSE_CODE, type ServerMessage } from "@pingo/shared/light";

// "outdated": the server is newer than this page and a reload did not fix it, so the socket stops retrying (OPS-005).
export type Status = "connecting" | "open" | "closed" | "outdated";

// One automatic reload per tab, so a page that stays outdated cannot reload forever.
const RELOAD_FLAG = "pingo-protocol-reload";
function reloadForNewVersion(): boolean {
  try {
    if (sessionStorage.getItem(RELOAD_FLAG)) return false;
    sessionStorage.setItem(RELOAD_FLAG, "1");
  } catch { /* storage blocked: still reload once, without the guard */ }
  window.location.reload();
  return true;
}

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
  let outdated = false;

  const detach = (socket: WebSocket) => {
    socket.onopen = socket.onmessage = socket.onclose = socket.onerror = null;
    try { socket.close(); } catch { /* already closed */ }
  };

  const open = () => {
    if (outdated || closedByUser) return;
    window.clearTimeout(retryTimer);
    window.clearTimeout(pongTimer);
    if (ws) detach(ws);
    onStatus("connecting");
    const socket = new WebSocket(`${base}/ws/${roomCode}?v=${PROTOCOL_VERSION}`);
    ws = socket;
    socket.onopen = () => {
      attempt = 0;
      try { sessionStorage.removeItem(RELOAD_FLAG); } catch { /* storage blocked */ }
      onStatus("open");
      onOpen();
    };
    socket.onmessage = (e) => {
      const msg = JSON.parse(e.data) as ServerMessage;
      if (msg.type === "pong") { window.clearTimeout(pongTimer); return; }
      onMessage(msg);
    };
    socket.onclose = (e: CloseEvent) => {
      if (ws !== socket) return;
      if (e.code === RELOAD_CLOSE_CODE) {
        // The server is newer than this page: reload once for the new code; if that does not help, stop.
        if (reloadForNewVersion()) return;
        outdated = true;
        window.clearTimeout(pongTimer);
        onStatus("outdated");
        return;
      }
      onStatus("closed");
      if (closedByUser) return;
      const delay = Math.min(1000 * 2 ** attempt, 8000);
      attempt += 1;
      retryTimer = window.setTimeout(open, delay);
    };
  };

  const check = () => {
    if (closedByUser || outdated) return;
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
