import { describe, expect, it } from "vitest";
import { claimHost, createLobby, joinLobby, kick, makeHost, moveSeat, normaliseName, setConnected, canHostCommand } from "./lobby";

function withPlayers(names: string[]) {
  let lobby = createLobby("ABCD");
  names.forEach((n, i) => {
    const r = joinLobby(lobby, `id-${i}`, n);
    if (!r.ok) throw new Error("setup failed");
    lobby = r.lobby;
  });
  return lobby;
}

describe("names", () => {
  it("accepts Arabic, Latin and emoji between 2 and 20 characters", () => {
    expect(normaliseName("  عمر  ")).toBe("عمر");
    expect(normaliseName("Osama")).toBe("Osama");
    expect(normaliseName("🎉🎉")).toBe("🎉🎉");
  });
  it("rejects names shorter than 2 or longer than 20 (BIZ-006)", () => {
    expect(normaliseName("a")).toBeNull();
    expect(normaliseName("a".repeat(21))).toBeNull();
    expect(normaliseName("a".repeat(20))).not.toBeNull();
  });
  it("counts emoji as one character", () => {
    expect(normaliseName("🎉".repeat(20))).not.toBeNull();
    expect(normaliseName("🎉".repeat(21))).toBeNull();
  });
});

describe("joining", () => {
  it("first player becomes host and gets seat 0", () => {
    const r = joinLobby(createLobby("ABCD"), "p1", "Osama");
    expect(r.ok && r.lobby.hostId).toBe("p1");
    expect(r.ok && r.player.seat).toBe(0);
  });
  it("numbers duplicate names", () => {
    const lobby = withPlayers(["Sara", "Sara", "Sara"]);
    expect(lobby.players.map((p) => p.name)).toEqual(["Sara", "Sara 2", "Sara 3"]);
  });
  it("rejoin with the same playerId keeps the same seat", () => {
    const lobby = withPlayers(["Ali", "Basel", "Chady"]);
    const offline = setConnected(lobby, "id-1", false);
    const back = joinLobby(offline, "id-1", "Basel");
    expect(back.ok && back.rejoined).toBe(true);
    expect(back.ok && back.player.seat).toBe(1);
    expect(back.ok && back.lobby.players.find((p) => p.playerId === "id-1")?.connected).toBe(true);
    expect(back.ok && back.lobby.players).toHaveLength(3);
  });
  it("rejects invalid names", () => {
    expect(joinLobby(createLobby("ABCD"), "p", "x")).toEqual({ ok: false, error: "invalid_name" });
  });
  it("caps the room at 20 players", () => {
    const names = Array.from({ length: 20 }, (_, i) => `Player${i}`);
    const full = withPlayers(names);
    expect(joinLobby(full, "extra", "Extra")).toEqual({ ok: false, error: "room_full" });
  });
});

describe("host commands", () => {
  it("only the host can kick", () => {
    const lobby = withPlayers(["Host", "Guest", "Other"]);
    expect(kick(lobby, "id-1", "id-2")).toBeNull();
    const after = kick(lobby, "id-0", "id-1");
    expect(after?.players.map((p) => p.name)).toEqual(["Host", "Other"]);
    expect(after?.players.map((p) => p.seat)).toEqual([0, 1]);
  });
  it("host cannot kick themselves", () => {
    expect(kick(withPlayers(["Host", "Guest"]), "id-0", "id-0")).toBeNull();
  });
  it("host can reorder seats and seats are renumbered", () => {
    const lobby = withPlayers(["Anas", "Basel", "Chady"]);
    const moved = moveSeat(lobby, "id-0", "id-2", 0);
    expect(moved?.players.map((p) => p.name)).toEqual(["Chady", "Anas", "Basel"]);
    expect(moved?.players.map((p) => p.seat)).toEqual([0, 1, 2]);
  });
  it("non-host cannot reorder", () => {
    expect(moveSeat(withPlayers(["Anas", "Basel"]), "id-1", "id-0", 1)).toBeNull();
  });
  it("canHostCommand is false for unknown actors", () => {
    expect(canHostCommand(withPlayers(["Anas"]), "nobody")).toBe(false);
  });
});

describe("screen host", () => {
  it("the creating screen claims host before any phone joins", () => {
    const lobby = claimHost(createLobby("ABCD"), "tv");
    const r = joinLobby(lobby, "phone", "Osama");
    expect(r.ok && r.lobby.hostId).toBe("tv");
    expect(r.ok && r.lobby.players).toHaveLength(1);
  });
  it("cannot take host from an existing host", () => {
    const lobby = claimHost(claimHost(createLobby("ABCD"), "tv"), "other");
    expect(lobby.hostId).toBe("tv");
  });
});

describe("make host", () => {
  const two = () => {
    let l = createLobby("ABCD");
    l = (joinLobby(l, "a", "Ali") as { ok: true; lobby: typeof l }).lobby;
    l = (joinLobby(l, "b", "Sara") as { ok: true; lobby: typeof l }).lobby;
    return l;
  };
  it("lets the host hand the host role to another player", () => {
    const l = two();
    expect(l.hostId).toBe("a");
    expect(makeHost(l, "a", "b")?.hostId).toBe("b");
  });
  it("refuses a non-host, a player not in the room, and the host itself", () => {
    const l = two();
    expect(makeHost(l, "b", "a")).toBeNull();
    expect(makeHost(l, "a", "zzz")).toBeNull();
    expect(makeHost(l, "a", "a")).toBeNull();
  });
});

// ARCH-025: owner, visibility and capacity on the room
import { claimHost as claimHostFn, createLobby as createLobbyFn, joinLobby as joinLobbyFn, makeHost as makeHostFn, roomMaxPlayers } from "./lobby";
describe("room owner and settings (ARCH-025)", () => {
  it("a new room is private with the default capacity and no owner yet", () => {
    const l = createLobbyFn("ABCD");
    expect(l.visibility).toBe("private");
    expect(roomMaxPlayers(l)).toBe(20);
    expect(l.ownerId).toBeNull();
  });
  it("the owner is the first host and stays the owner when the host role is handed on", () => {
    let l = createLobbyFn("ABCD");
    const a = joinLobbyFn(l, "p-a", "Alice");
    if (!a.ok) throw new Error("join");
    l = a.lobby;
    const b = joinLobbyFn(l, "p-b", "Bob");
    if (!b.ok) throw new Error("join");
    l = b.lobby;
    expect(l.ownerId).toBe("p-a");
    const moved = makeHostFn(l, "p-a", "p-b");
    expect(moved?.hostId).toBe("p-b");
    expect(moved?.ownerId).toBe("p-a");
  });
  it("a screen that claims an empty room becomes its owner too", () => {
    expect(claimHostFn(createLobbyFn("ABCD"), "tv-1").ownerId).toBe("tv-1");
  });
  it("the room's own capacity is enforced", () => {
    const l = { ...createLobbyFn("ABCD"), maxPlayers: 2 };
    const a = joinLobbyFn(l, "p-a", "Alice"); if (!a.ok) throw new Error();
    const b = joinLobbyFn(a.lobby, "p-b", "Bob"); if (!b.ok) throw new Error();
    expect(joinLobbyFn(b.lobby, "p-c", "Cy")).toEqual({ ok: false, error: "room_full" });
  });
  it("a room saved before these fields existed still takes players, with the defaults", () => {
    const old = { roomCode: "ABCD", hostId: null, players: [] };
    const r = joinLobbyFn(old, "p-a", "Alice");
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.lobby.ownerId).toBe("p-a");
  });
});
