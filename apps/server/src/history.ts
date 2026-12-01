// Saved games (ARCH-019): the one module that reads and writes saved_games and saved_game_players. The room writes a
// finished game through it, and the account routes read, unlink and delete through it. Nothing else touches these tables.

export interface HistoryRow { id: string; game: string; endedAt: number | null; standings: string | null }
export interface HistoryPlayer { name: string; userId: string | null }

// My games, newest first (at most 10).
export async function listHistory(db: D1Database, userId: string): Promise<HistoryRow[]> {
  const { results } = await db.prepare(
    `SELECT sg.id, sg.game, sg.ended_at AS endedAt, sg.standings_json AS standings
     FROM saved_games sg JOIN saved_game_players p ON p.saved_game_id = sg.id
     WHERE p.user_id = ? ORDER BY sg.ended_at DESC LIMIT 10`)
    .bind(userId).all<HistoryRow>();
  return results ?? [];
}

// Did this user play in the game?
export async function playedIn(db: D1Database, gameId: string, userId: string): Promise<boolean> {
  const row = await db.prepare("SELECT 1 AS yes FROM saved_game_players WHERE saved_game_id = ? AND user_id = ?")
    .bind(gameId, userId).first<{ yes: number }>();
  return !!row;
}

// Removes my link to one game, in the table and in the stored player list (kept in step for rollback).
export async function unlinkFromGame(db: D1Database, gameId: string, userId: string): Promise<void> {
  const row = await db.prepare("SELECT players_json AS players FROM saved_games WHERE id = ?").bind(gameId).first<{ players: string }>();
  const players = row ? (JSON.parse(row.players) as HistoryPlayer[]) : [];
  const next = players.map((p) => (p.userId === userId ? { ...p, userId: null } : p));
  await db.batch([
    db.prepare("UPDATE saved_game_players SET user_id = NULL WHERE saved_game_id = ? AND user_id = ?").bind(gameId, userId),
    db.prepare("UPDATE saved_games SET players_json = ? WHERE id = ?").bind(JSON.stringify(next), gameId),
  ]);
}

// Every game this user played in, for account deletion.
export async function gamesOf(db: D1Database, userId: string): Promise<string[]> {
  const { results } = await db.prepare("SELECT saved_game_id AS id FROM saved_game_players WHERE user_id = ?").bind(userId).all<{ id: string }>();
  return (results ?? []).map((r) => r.id);
}

// The stored player list of a game, with my link removed (kept in step with the table for rollback).
export async function unlinkInPlayersJson(db: D1Database, gameId: string, userId: string): Promise<void> {
  const row = await db.prepare("SELECT players_json AS players FROM saved_games WHERE id = ?").bind(gameId).first<{ players: string }>();
  if (!row) return;
  const players = (JSON.parse(row.players) as HistoryPlayer[]).map((p) => (p.userId === userId ? { ...p, userId: null } : p));
  await db.prepare("UPDATE saved_games SET players_json = ? WHERE id = ?").bind(JSON.stringify(players), gameId).run();
}

// A statement that clears my seats, for a batch (account deletion runs it before the user row goes).
export const unlinkSeatsStatement = (db: D1Database, userId: string) =>
  db.prepare("UPDATE saved_game_players SET user_id = NULL WHERE user_id = ?").bind(userId);

// Writes a finished game: the history row, then one seat row per player. Both are idempotent (ON CONFLICT / OR IGNORE),
// so a retry after a failed write adds nothing twice (ARCH-005, ARCH-006).
export async function insertFinishedGame(db: D1Database, g: {
  historyId: string; gameId: string; roomCode: string; players: HistoryPlayer[]; endedAt: number; standings: unknown[] | null;
}): Promise<void> {
  await db.prepare("INSERT INTO saved_games (id, game, room_code, players_json, ended_at, standings_json) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING")
    .bind(g.historyId, g.gameId, g.roomCode, JSON.stringify(g.players), g.endedAt, g.standings ? JSON.stringify(g.standings) : null).run();
  const seats = g.players.map((p, seat) =>
    db.prepare("INSERT OR IGNORE INTO saved_game_players (saved_game_id, seat, name, user_id) VALUES (?, ?, ?, ?)").bind(g.historyId, seat, p.name, p.userId));
  if (seats.length > 0) await db.batch(seats);
}
