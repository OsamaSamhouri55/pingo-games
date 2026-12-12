# ADR 0003: finish the game adapters and split the Room

Status: proposed (12 Dec 2026). Covers ARCH-002. ARCH-018 is deferred, see below.

## Where things stand

- **Done.** `apps/server/src/games.ts` is a registry: one `GameAdapter` per game, typed as a mapped type over `GameId`, so a
  game with no adapter is a compile error. Each adapter has `setup`, `act`, `playerView`, `hostView`, `isDone`, `usedKeys`,
  an optional `deadline`, and `usesSeen`. The Room reaches games only through `adapterFor`, `actOn` and the view helpers.
  The wire view is typed per game (ARCH-022).
- **Still in `room.ts` (587 lines).** One branch on the game id remains: `letters` loads the dictionary inside the Room before
  it calls `actOn` (room.ts, the `action` handler). The Room also mixes four jobs in one class: lobby and seats, the WebSocket
  protocol (close codes, versions, broadcast), storage, and the game runner (load, act, save, end, timers).
- **Deferred.** ARCH-018 asks for a shared `GameModule` contract (PLAN.md section 3: id, name, player counts, modes,
  config schema, result, spectator view). The owner deferred it on 3 Dec 2026 until the editor work starts. This plan does
  not change the game packages.

## Decision

1. **Dictionary through the adapter.** Add an optional `needs?: "dictionary"` to `GameAdapter`. The Room loads what an
   adapter declares, then passes it to `act` through `ActInput`. The `letters` branch in `room.ts` goes away. The
   `letters` adapter keeps its current behaviour: a failed load still answers `dictionary_unavailable`.
2. **Split the Room into three modules, keeping the Durable Object in `room.ts`.** The Worker's `class_name` binding
   needs the class exported from the entry module, so `room.ts` keeps `export class Room` and delegates to:
   - `lobby.ts`: members, seats, host transfer, kicks, removed-id list (SEC-017).
   - `socket.ts`: WebSocket attach and close, protocol version check (close 4426), per-connection view building, broadcast.
   - `game-runner.ts`: load, act, save, finish, deadline timers, seen set loading.
   Each module takes the storage and env it needs as arguments. None of them imports the Durable Object class.
3. **ARCH-018 stays deferred.** When the editor work starts, the shared `GameModule` type goes into `packages/engine`
   as types only, with one adapter per game, as this ADR's adapters already are. Nothing here blocks that.

## Steps (one PR each, in order)

| Step | Change | Size | Done when |
|---|---|---|---|
| 1 | `needs` field and dictionary loading in the Room; delete the `letters` branch | S | `letters` plays as before; `room.test.ts` and `arch-room.test.ts` pass unchanged |
| 2 | Extract `game-runner.ts` (load, act, save, finish, deadlines); no behaviour change | M | Room tests pass unchanged; the file has no direct storage calls outside the runner |
| 3 | Extract `socket.ts`: accepting and refusing sockets, the attachment, frame sending, and the online check. Views and broadcast stay in the Room, because the room tests call `viewFor` and `broadcast` directly | M | `room-broadcast.test.ts`, `room-intents.test.ts`, and the protocol tests pass unchanged |
| 4 | Extract `lobby.ts`: the seats, guests and removed-player list. The join, watch, host and kick handling stays in the Room's message handler, and so does account deletion's seat write, which the Room still does itself | M | `sec-017-kicked-player.test.ts` and the seat tests pass unchanged |
| 5 | Architecture guard: the Room may import the three modules and the registry, and no game package may import `apps/server` | S | `architecture-rules.test.ts` fails on a bad import |

Steps 2 to 4 move code only. A step that needs a test change to pass is a behaviour change, so it does not belong in
that step.

## Not changing

- Wire protocol (`PROTOCOL_VERSION` stays 2), message shapes and close codes.
- Durable Object storage keys (`REMOVED_KEY` and the rest) and the SQL schema. No migration.
- Game packages under `packages/games/*`.
- Deploy order and rollback. The steps are server-only refactors; each one still needs the normal CI and the owner's
  manual deploy.

## Risks

- **Storage access from three modules.** A missed write could skip the saved game or the removed-id list. Mitigation:
  step 2 moves every storage call into the runner, and the guard in step 5 checks it.
- **Timers.** Deadlines live in the runner. A move that changes when a timer is set would change game timing. Mitigation:
  the timer tests in `room-idle.test.ts` run unchanged in every step.
- **Test churn.** A refactor that edits tests to pass is no longer a refactor. The rule above applies to every step.

## Effort and order

About four PRs of work for one engineer: step 1 (small), then steps 2 to 4 (each medium), then step 5 (small). Steps 2
to 4 can be reviewed on their own, so the owner can stop after any of them.

## Revisit when

- The editor work starts (ARCH-018).
- `room.ts` grows past about 600 lines again, or a new game needs a Room branch.
