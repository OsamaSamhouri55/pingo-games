# End-to-end socket tests

Each script plays a TV and several phones over real WebSockets against a running server and prints PASS/FAIL lines.
Players must be signed in, so each simulated player registers its own test account (`session.mjs`).

## Run locally (recommended)
```sh
cd apps/server && pnpm db:migrate:local     # first time only
pnpm dev:server                             # Worker on :8787 (a second terminal)
cd ../.. && node tests/e2e/lobby.mjs ws://127.0.0.1:8787
```
Every script takes the server URL as its first argument. Most take an optional room code as the second; without one, a fresh random code is used.
Test accounts are created on the local database only.

## Live server
The scripts refuse to register accounts on the live server. To run them against pingoapp.me, set `PINGO_COOKIE` to the `pingo_session`
cookie from your own browser. Every simulated player then uses that one account, so most multi-player checks will fail there.
Live checks should be done with Playwright (planned), not these scripts.

## Scripts
- `lobby.mjs`: join, drop and rejoin with the same account, kick, non-host kick refused.
- `tv-host.mjs`: a TV host claims the room, phones join, the TV kicks.
- `reconnect-host.mjs`: host screen handover, stale close after reconnect, heartbeat, a new host starts a game.
- `seen-jeem.mjs`: Answer Right (جاوب صح) quick-fire, board and final round.
- `fill-the-list.mjs`: race and turns modes.
- `mafia-app.mjs`: app-narrated Mafia: night, dawn, the Sheikh's check, nominations, end.
- `mafia-dakheel.mjs`: human-narrated Mafia with roles hidden, a reconnect keeping the role, then Al-Dakheel with two spies.

`WAIT=2` multiplies the waits for slower machines.
