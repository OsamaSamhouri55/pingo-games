// Server -> client message types (types only, no runtime code, so the web bundle stays small).
export type ServerMessage =
  | { type: "hello"; roomCode: string; playerId: string; rejoined: boolean }
  | { type: "lobby"; roomCode: string; hostId: string | null; players: { playerId: string; name: string; seat: number; connected: boolean; remote: boolean }[] }
  | { type: "kicked" }
  // strokeDelta (drawing only, PERF-004): the view has no strokes; add these after the strokes the client already has
  | { type: "game"; view: unknown; strokeDelta?: { after: number; strokes: unknown[] } }
  | { type: "echo"; from: string; text: string; at: number }
  | { type: "pong" }
  | { type: "error"; message: string };
