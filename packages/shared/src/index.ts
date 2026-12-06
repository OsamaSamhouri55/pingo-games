import { config, z } from "zod";

// Zod checks at first use whether the page allows eval, by trying `new Function("")`. Under a Content-Security-Policy
// without 'unsafe-eval' that check is reported as a violation. jitless skips it, and Zod uses its normal, slightly
// slower parser instead. The messages here are small, so the cost does not matter (SEC-010).
config({ jitless: true });

// Four-letter room codes without confusing characters (no O/0, I/1).
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const ROOM_CODE_LENGTH = 4;

export const RoomCode = z
  .string()
  .length(ROOM_CODE_LENGTH)
  .regex(new RegExp(`^[${ROOM_CODE_ALPHABET}]+$`));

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

// Client -> server messages (PLAN.md section 3).
// The longest display name anyone can have or join with. Registration, join and the server all use this (OPS-015).
export const MAX_NAME = 20;

export const ClientMessage = z.discriminatedUnion("type", [
  z.object({ type: z.literal("join"), name: z.string().min(1).max(MAX_NAME), token: z.uuid().optional() }),
  z.object({ type: z.literal("action"), action: z.string().max(64), payload: z.unknown().optional() }),
  z.object({ type: z.literal("host"), command: z.enum(["kick", "move", "makeHost"]), playerId: z.uuid(), toSeat: z.number().int().min(0).optional() }),
  // The TV/laptop screen: watches the room without a seat; the creator's screen claims host.
  z.object({ type: z.literal("watch"), token: z.uuid(), claimHost: z.boolean().optional() }),
  // Host starts a game with its settings; the game module validates the config.
  z.object({ type: z.literal("start"), game: z.enum(START_GAME_IDS), config: z.record(z.string(), z.unknown()).default({}) }),
  z.object({ type: z.literal("endGame") }),
  z.object({ type: z.literal("ping") }),
]);
export type ClientMessage = z.infer<typeof ClientMessage>;

// Server -> client messages.
export type ServerMessage =
  // resumeToken: a guest's secret to keep its seat, sent only to the device that just joined (SEC-012).
  | { type: "hello"; roomCode: string; playerId: string; rejoined: boolean; resumeToken?: string }
  | { type: "lobby"; roomCode: string; hostId: string | null; players: { playerId: string; name: string; seat: number; connected: boolean; remote: boolean }[] }
  | { type: "kicked" }
  | { type: "game"; view: GameView | null }
  // Protocol 2+: the lobby and the game in one message, so a client renders once per update.
  | { type: "room"; roomCode: string; hostId: string | null; players: { playerId: string; name: string; seat: number; connected: boolean; remote: boolean }[]; view: GameView | null }
  | { type: "pong" }
  | { type: "error"; message: string };

export const playerIdSchema = z.uuid();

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
