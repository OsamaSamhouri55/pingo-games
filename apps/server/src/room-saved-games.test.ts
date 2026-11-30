import { describe, expect, it, beforeEach } from "vitest";
import { createLobby } from "@pingo/engine";
import { Room } from "./room";
import { migratedDb } from "./test/d1";

// PERF-005: when a game finishes, each logged-in player gets a link row, or the game never shows in their history.
describe("finishing a game writes the history links (PERF-005)", () => {
  beforeEach(() => {
    (globalThis as { WebSocketRequestResponsePair?: unknown }).WebSocketRequestResponsePair = class {};
  });

  it("links logged-in players to the saved game and skips guests", async () => {
    const { raw, DB } = migratedDb();
    raw.prepare("INSERT INTO users (id, display_name) VALUES ('u-dina', 'Dina')").run();
    const state = { storage: { get: async () => undefined, put: async () => {}, delete: async () => {}, deleteAll: async () => {} } };
    const room = new Room({ ...state, getWebSockets: () => [], setWebSocketAutoResponse: () => {} } as never, { DB }) as unknown as {
      maybeFinish: (lobby: unknown, game: unknown) => Promise<void>; viewFor: () => unknown;
    };
    room.viewFor = () => ({}); // no standings here: the view is not under test
    const lobby = createLobby("ABCD");
    lobby.players = [
      { playerId: "u-dina", name: "Dina", seat: 0, connected: true, remote: false },
      { playerId: "guest-1", name: "Guest", seat: 1, connected: true, remote: false },
    ] as never;
    await room.maybeFinish(lobby, { id: "drawing", state: { done: true, used: [] } as never });

    const games = raw.prepare("SELECT id FROM saved_games").all() as { id: string }[];
    expect(games).toHaveLength(1);
    const links = raw.prepare("SELECT user_id, game_id FROM saved_game_players").all() as { user_id: string; game_id: string }[];
    expect(links).toEqual([{ user_id: "u-dina", game_id: games[0].id }]);
  });
});
