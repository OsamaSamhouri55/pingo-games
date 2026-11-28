// Sign-in for the end-to-end scripts. A room needs signed-in players, and a player's id is their account id.
//  - Local server (localhost): each client registers its own throwaway test account, so every simulated player is a separate player.
//  - Live server: set PINGO_COOKIE to one pingo_session cookie from your own browser. Every client then uses that single account,
//    so run only single-player checks against the live server. No passwords are stored here.
const LIVE_COOKIE = process.env.PINGO_COOKIE ?? "";

async function register(base) {
  const http = base.replace(/^ws/, "http");
  if (LIVE_COOKIE) return LIVE_COOKIE;
  if (!/^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(http)) {
    throw new Error("Live server: set PINGO_COOKIE to your pingo_session cookie first.");
  }
  const username = "e2e" + Math.random().toString(36).slice(2, 10);
  const res = await fetch(`${http}/api/auth/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username, password: "e2e-test-pass-1", displayName: "E2E " + username }),
  });
  const match = (res.headers.get("set-cookie") ?? "").match(/pingo_session=[0-9a-f]{64}/);
  if (res.status !== 201 || !match) throw new Error(`sign-in failed: ${res.status}`);
  return match[0];
}

// Opens a socket to a room as a player. Pass `cookie` to reconnect as an existing player (same account, same seat).
// `id` is the player's id, taken from the server's hello message.
export async function newClient(base, room, cookie) {
  const session = cookie ?? (await register(base));
  const ws = new WebSocket(`${base}/ws/${room}`, { headers: { cookie: session } });
  const msgs = [];
  const client = {
    ws, msgs, cookie: session, id: undefined,
    last: (t) => msgs.filter((m) => m.type === t).at(-1),
    send: (m) => ws.send(typeof m === "string" ? m : JSON.stringify(m)),
  };
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    msgs.push(m);
    if (m.type === "hello") client.id = m.playerId;
  };
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  return client;
}

// A fresh room code (4 characters from A–Z and 2–9, no O/0/I/1). Rooms persist for 12 hours, so each run uses a new one.
export function randomRoom() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 4; i++) s += alphabet[Math.floor(Math.random() * alphabet.length)];
  return s;
}
