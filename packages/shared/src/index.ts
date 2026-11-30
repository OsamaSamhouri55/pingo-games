import { z } from "zod";
import { ROOM_CODE_RE, ROOM_CODE_LENGTH } from "./room-code";

export * from "./room-code";
export type { ServerMessage } from "./messages";
export * from "./standings";

export const RoomCode = z.string().length(ROOM_CODE_LENGTH).regex(ROOM_CODE_RE);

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

export const playerIdSchema = z.string().uuid();
