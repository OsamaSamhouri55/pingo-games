// The GameModule contract from PLAN.md section 3 (ARCH-018). Type-only: this file has no runtime code.
// Nothing uses it yet. Games are still wired through apps/server/src/games.ts (GameAdapter), and that
// adapter will be moved onto this type one game at a time.
import type { Player } from "./lobby";
import type { Rng } from "./rng";

export type PlayerId = Player["playerId"];

// Read-only facts a rule may need for one action. Times come from the server clock, never the client.
export interface GameCtx {
  now: number;
  rng: Rng;
  isHost: boolean;
}

// Anything with a parse step. Matches zod's schema shape without importing zod into the engine.
export interface ConfigSchema<Config> {
  parse(input: unknown): Config;
}

export type TeamMode = "individual" | "teams" | "pairs";
export type GameMode = "screen" | "phones-only" | "pass-and-play";

export interface GameModule<State, Config, HostViewT, PlayerViewT, Result, Narration = never> {
  id: string;
  name: { ar: string; en: string };
  minPlayers: number;
  maxPlayers: number;
  teamMode: TeamMode;
  supportedModes: GameMode[];
  requiresScreen: boolean;
  defaultConfig: Config;
  configSchema: ConfigSchema<Config>;
  setup(players: Player[], config: Config, rng: Rng): State;
  actions: Record<string, (state: State, actor: PlayerId, payload: unknown, ctx: GameCtx) => State>;
  onTimer?(state: State, timerId: string, ctx: GameCtx): State;
  hostView(state: State): HostViewT;
  playerView(state: State, id: PlayerId): PlayerViewT;
  spectatorView(state: State): HostViewT;
  narration?(state: State): Narration[];
  result(state: State): Result | null;
}
