import { config, z } from "zod";

// Zod checks at first use whether the page allows eval, by trying `new Function("")`. Under a Content-Security-Policy
// without 'unsafe-eval' that check is reported as a violation. jitless skips it, and Zod uses its normal, slightly
// slower parser instead. The messages here are small, so the cost does not matter (SEC-010).
config({ jitless: true });

// Re-exported so the server keeps one import path. The web app uses "@pingo/shared/light" and never loads zod (PERF-006).
export * from "./light";
import { MAX_NAME, ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH, START_GAME_IDS } from "./light";

export const RoomCode = z
  .string()
  .length(ROOM_CODE_LENGTH)
  .regex(new RegExp(`^[${ROOM_CODE_ALPHABET}]+$`));

// Client -> server messages (PLAN.md section 3).
export const ClientMessage = z.discriminatedUnion("type", [
  // method and sinceOpenMs are usage detail only (usage events): how the phone reached the join page, and how long it was open first.
  z.object({
    type: z.literal("join"), name: z.string().min(1).max(MAX_NAME), token: z.uuid().optional(),
    method: z.enum(["qr", "link", "code"]).optional(), sinceOpenMs: z.number().int().min(0).max(86_400_000).optional(),
  }),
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

export const playerIdSchema = z.uuid();
