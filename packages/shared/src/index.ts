import { z } from "zod";

// Four-letter room codes without confusing characters (no O/0, I/1).
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const ROOM_CODE_LENGTH = 4;

export const RoomCode = z
  .string()
  .length(ROOM_CODE_LENGTH)
  .regex(new RegExp(`^[${ROOM_CODE_ALPHABET}]+$`));

// Client -> server messages (PLAN.md section 3).
export const ClientMessage = z.discriminatedUnion("type", [
  z.object({ type: z.literal("join"), name: z.string().min(1).max(16), token: z.string().uuid().optional() }),
  z.object({ type: z.literal("action"), action: z.string().max(64), payload: z.unknown().optional() }),
  z.object({ type: z.literal("host"), command: z.enum(["kick", "move", "makeHost"]), playerId: z.string().uuid(), toSeat: z.number().int().min(0).optional() }),
  // The TV/laptop screen: watches the room without a seat; the creator's screen claims host.
  z.object({ type: z.literal("watch"), token: z.string().uuid(), claimHost: z.boolean().optional() }),
  // Host starts a game with its settings; the game module validates the config.
  z.object({ type: z.literal("start"), game: z.enum(["mafia", "dakheel", "seenJeem", "fillList", "secretHitler", "boardQuiz", "charades", "whoAmI", "drawing", "wordChain", "fiveRight", "letters", "scale", "oneHint", "auction", "cipher"]), config: z.record(z.unknown()).default({}) }),
  z.object({ type: z.literal("endGame") }),
  z.object({ type: z.literal("ping") }),
]);
export type ClientMessage = z.infer<typeof ClientMessage>;

// Server -> client messages.
export type ServerMessage =
  | { type: "hello"; roomCode: string; playerId: string; rejoined: boolean }
  | { type: "lobby"; roomCode: string; hostId: string | null; players: { playerId: string; name: string; seat: number; connected: boolean; remote: boolean }[] }
  | { type: "kicked" }
  | { type: "game"; view: unknown }
  | { type: "echo"; from: string; text: string; at: number }
  | { type: "pong" }
  | { type: "error"; message: string };

export const playerIdSchema = z.string().uuid();

export function generateRoomCode(random: () => number = Math.random): string {
  let out = "";
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    out += ROOM_CODE_ALPHABET[Math.floor(random() * ROOM_CODE_ALPHABET.length)];
  }
  return out;
}
export * from "./standings";
