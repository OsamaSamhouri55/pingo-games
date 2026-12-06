// Every game view the server can send to a client (ARCH-022). The unions live in @pingo/shared (the wire contract).
export type { GameView, HostGameView } from "@pingo/shared/light";
import type { GameView, HostGameView } from "@pingo/shared/light";

// The one place a server message becomes a client view. The server builds it from the game's own view functions.
export const asGameView = (view: unknown): GameView | null => (view ?? null) as GameView | null;

export const asHostGameView = (view: unknown): HostGameView | null => (view ?? null) as HostGameView | null;
