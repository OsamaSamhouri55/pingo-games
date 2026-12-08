// Pure lobby logic: no DOM, no Cloudflare APIs, no Math.random (PLAN section 2).
// The Room Durable Object persists this state and builds per-connection views from it.

export interface Player {
  playerId: string;      // anonymous device id (PLAN 9.1); never the typed name
  name: string;          // display name, duplicates numbered
  seat: number;          // seat order on the TV, 0-based
  connected: boolean;
  remote: boolean;       // joined from outside the room's Wi-Fi (flag set by the client)
}

export interface Lobby {
  roomCode: string;
  hostId: string | null;  // who may run host commands now (the operator; it moves with makeHost and claimHost)
  players: Player[];      // ordered by seat
  // ARCH-025: the room's owner and settings, for public rooms and moderation later. Optional so a room saved before
  // these existed still loads: readers use the defaults below.
  ownerId?: string | null;        // the first host; it does not move when the host role is handed on
  visibility?: RoomVisibility;    // 'private' until public rooms exist
  maxPlayers?: number;            // seats in this room (defaults to MAX_PLAYERS)
}

export type RoomVisibility = "private" | "public";

export const MAX_PLAYERS = 20;

export const roomMaxPlayers = (lobby: Lobby): number => lobby.maxPlayers ?? MAX_PLAYERS;
export const NAME_MIN = 2;
export const NAME_MAX = 20; // BIZ-006: the same limit as the shared MAX_NAME and the join screen (owner, 9 Dec 2026)

export function createLobby(roomCode: string): Lobby {
  return { roomCode, hostId: null, players: [], ownerId: null, visibility: "private", maxPlayers: MAX_PLAYERS };
}

// Name must be 2–16 characters after trimming. Arabic, Latin, emoji allowed.
export function normaliseName(raw: string): string | null {
  const name = raw.trim().replace(/\s+/g, " ");
  const length = [...name].length; // count code points, so emoji count as one
  if (length < NAME_MIN || length > NAME_MAX) return null;
  return name;
}

// Duplicate names get " 2", " 3"… appended (PLAN section 4).
function uniqueName(lobby: Lobby, base: string, exceptId?: string): string {
  const taken = new Set(lobby.players.filter((p) => p.playerId !== exceptId).map((p) => p.name));
  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) {
    const candidate = `${base} ${n}`;
    if (!taken.has(candidate)) return candidate;
  }
}

export type JoinResult =
  | { ok: true; lobby: Lobby; player: Player; rejoined: boolean }
  | { ok: false; error: "invalid_name" | "room_full" };

// Join or rejoin. A known playerId reconnects to the same seat (PLAN section 4).
export function joinLobby(lobby: Lobby, playerId: string, rawName: string, remote = false): JoinResult {
  const existing = lobby.players.find((p) => p.playerId === playerId);
  if (existing) {
    const updated = lobby.players.map((p) => (p.playerId === playerId ? { ...p, connected: true } : p));
    const player = updated.find((p) => p.playerId === playerId)!;
    return { ok: true, lobby: { ...lobby, hostId: lobby.hostId ?? (lobby.ownerId ? null : playerId), ownerId: lobby.ownerId ?? lobby.hostId ?? playerId, players: updated }, player, rejoined: true };
  }
  const name = normaliseName(rawName);
  if (!name) return { ok: false, error: "invalid_name" };
  if (lobby.players.length >= roomMaxPlayers(lobby)) return { ok: false, error: "room_full" };

  const player: Player = {
    playerId,
    name: uniqueName(lobby, name),
    seat: lobby.players.length,
    connected: true,
    remote,
  };
  // A room that once had a host (ownerId set) keeps its seat empty until that host returns (SEC-018); only a new room gives the seat to a joiner.
  const next: Lobby = { ...lobby, hostId: lobby.hostId ?? (lobby.ownerId ? null : playerId), ownerId: lobby.ownerId ?? lobby.hostId ?? playerId, players: [...lobby.players, player] };
  return { ok: true, lobby: next, player, rejoined: false };
}

// Mark a player offline without removing their seat (PLAN: greyed out, seat kept).
export function setConnected(lobby: Lobby, playerId: string, connected: boolean): Lobby {
  return {
    ...lobby,
    players: lobby.players.map((p) => (p.playerId === playerId ? { ...p, connected } : p)),
  };
}

// Only the host may kick (permissions check is one function, PLAN 9.1).
export function canHostCommand(lobby: Lobby, actorId: string): boolean {
  return lobby.hostId === actorId;
}

export function kick(lobby: Lobby, actorId: string, targetId: string): Lobby | null {
  if (!canHostCommand(lobby, actorId) || targetId === actorId) return null;
  return renumber({ ...lobby, players: lobby.players.filter((p) => p.playerId !== targetId) });
}

// Move a player to a new seat position (host reorders seats).
export function moveSeat(lobby: Lobby, actorId: string, playerId: string, toSeat: number): Lobby | null {
  if (!canHostCommand(lobby, actorId)) return null;
  const from = lobby.players.findIndex((p) => p.playerId === playerId);
  if (from < 0 || toSeat < 0 || toSeat >= lobby.players.length) return null;
  const copy = [...lobby.players];
  const [moved] = copy.splice(from, 1);
  copy.splice(toSeat, 0, moved);
  return renumber({ ...lobby, players: copy });
}

function renumber(lobby: Lobby): Lobby {
  return { ...lobby, players: lobby.players.map((p, i) => ({ ...p, seat: i })) };
}

// The host hands the host role to another player in the room (the plan: the host role is a seat flag the host can move).
export function makeHost(lobby: Lobby, actorId: string, targetId: string): Lobby | null {
  if (!canHostCommand(lobby, actorId) || targetId === actorId) return null;
  if (!lobby.players.some((p) => p.playerId === targetId)) return null;
  return { ...lobby, hostId: targetId };
}

// The screen that created the room becomes host if nobody is host yet.
export function claimHost(lobby: Lobby, id: string): Lobby {
  return lobby.hostId ? lobby : { ...lobby, hostId: id, ownerId: lobby.ownerId ?? id };
}

// An account was deleted: its player leaves the room, seats are renumbered, and the host role is cleared if they held it (OPS-008).
export function forgetPlayer(lobby: Lobby, playerId: string): Lobby {
  const listed = lobby.players.some((p) => p.playerId === playerId);
  if (!listed && lobby.hostId !== playerId) return lobby;
  return renumber({ ...lobby, hostId: lobby.hostId === playerId ? null : lobby.hostId, players: lobby.players.filter((p) => p.playerId !== playerId) });
}
