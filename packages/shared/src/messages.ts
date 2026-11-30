// Server -> client message types (types only, no runtime code, so the web bundle stays small).
export type ServerMessage =
  | { type: "hello"; roomCode: string; playerId: string; rejoined: boolean }
  | { type: "lobby"; roomCode: string; hostId: string | null; players: { playerId: string; name: string; seat: number; connected: boolean; remote: boolean }[] }
  | { type: "kicked" }
  | { type: "game"; view: unknown }
  | { type: "echo"; from: string; text: string; at: number }
  | { type: "pong" }
  | { type: "error"; message: string };
