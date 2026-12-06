// Zod-free shared code. The web app imports this entry, so zod (about 59 KB minified) stays out of the phone and TV bundles (PERF-006).
// The server imports "@pingo/shared", which adds the zod schemas in index.ts.

// Four-letter room codes without confusing characters (no O/0, I/1).
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const ROOM_CODE_LENGTH = 4;

// The same rule as the server's RoomCode schema, without zod: the web app checks codes with this (PERF-006).
export const ROOM_CODE_RE = new RegExp(`^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH}}$`);
export const isRoomCode = (value: unknown): value is string => typeof value === "string" && ROOM_CODE_RE.test(value);

// The games a host can start, in the order the picker shows them. This is the one list: the start message, the
// web catalog and the tests all use it (ARCH-001). Changing it changes the wire protocol.
export const START_GAME_IDS = [
  "mafia", "dakheel", "seenJeem", "fillList", "secretHitler", "boardQuiz", "charades", "whoAmI", "drawing", "wordChain",
  "fiveRight", "letters", "scale", "oneHint", "auction", "cipher",
] as const;
export type StartGameId = (typeof START_GAME_IDS)[number];
// Every game the server runs: the start list plus mafiaApp (the app-narrated Mafia, started as "mafia" with mode "app").
export const GAME_IDS = [...START_GAME_IDS, "mafiaApp"] as const;
export type GameId = (typeof GAME_IDS)[number];

// The WebSocket protocol version (OPS-003). The client sends it on connect; a Worker refuses a client newer than itself,
// so a Pages build that outruns the Worker reconnects instead of breaking silently. Bump it only for breaking changes.
// Version 2 adds the "room" message (lobby and game in one message, PERF-014). Version 1 clients still get the two messages.
export const PROTOCOL_VERSION = 2;
// Close code for "this client's protocol is not supported: reload" (an app-level code, 4000 to 4999). A browser cannot
// read an HTTP status on a WebSocket, so the room accepts the socket and closes it with this code (OPS-005).
export const RELOAD_CLOSE_CODE = 4426;

// The longest display name anyone can have or join with. Registration, join and the server all use this (OPS-015).
export const MAX_NAME = 20;

// Server -> client messages.
export type ServerMessage =
  // resumeToken: a guest's secret to keep its seat, sent only to the device that just joined (SEC-012).
  | { type: "hello"; roomCode: string; playerId: string; rejoined: boolean; resumeToken?: string }
  | { type: "lobby"; roomCode: string; hostId: string | null; players: { playerId: string; name: string; seat: number; connected: boolean; remote: boolean }[] }
  | { type: "kicked" }
  | { type: "game"; view: GameView | null; strokeDelta?: { after: number; strokes: unknown[] } }
  // Protocol 2+: the lobby and the game in one message, so a client renders once per update.
  | { type: "room"; roomCode: string; hostId: string | null; players: { playerId: string; name: string; seat: number; connected: boolean; remote: boolean }[]; view: GameView | null; strokeDelta?: { after: number; strokes: unknown[] } }
  | { type: "pong" }
  | { type: "error"; message: string };

// A value in [0, 1) from the Web Crypto random source (ARCH-033). Works in browsers, Workers and Node 19+.
export function cryptoRandom(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
}

// A room code is a join credential, so it comes from the Web Crypto random source by default. Tests may pass their own.
export function generateRoomCode(random: () => number = cryptoRandom): string {
  let out = "";
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    out += ROOM_CODE_ALPHABET[Math.floor(random() * ROOM_CODE_ALPHABET.length)];
  }
  return out;
}
export * from "./standings";
export * from "./game-views";
import type { GameView } from "./game-views";
export * from "./errors";
export * from "./manifest";
