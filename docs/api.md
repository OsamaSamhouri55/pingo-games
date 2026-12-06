# Pingo HTTP and WebSocket API

Written for: developers who change the server or the web app, and a future mobile app.

## Errors: one shape
Every API error is JSON `{ "error": "<code>" }` with the HTTP status. The web app matches on the code, so do not rename a code without changing the web app in the same release.

| Code | Status | Where |
|---|---|---|
| `not_logged_in` | 401 | account routes |
| `login_required` | 401 | `/ws/:code`, `/api/rooms/:code` |
| `bad_request` | 400 | account routes (missing or wrong body) |
| `confirm_required` | 400 | `/api/account/delete` without `{"confirm":"DELETE"}` |
| `bad_username`, `bad_password` | 400 | register |
| `bad_room_code` | 400 | `/api/rooms/:code`, `/ws/:code` |
| `bad_state` | 400 | Google callback (state did not match) |
| `username_taken` | 409 | register |
| `wrong_credentials` | 401 | login (same answer for a wrong username or password) |
| `too_many_attempts` | 429 | login, register and room-code checks |
| `google_not_configured` | 503 | Google routes when the client ID or the secret is missing |
| `google_exchange_failed` | 502 | Google callback |
| `expected_websocket` | 426 | `/ws/:code` request without an Upgrade header (reached through the room) |
| `upgrade_required` | 426 | `/ws/:code` with a protocol version newer than the server |
| `forbidden_origin` | 403 | `/ws/:code` from another site |
| `admin_not_configured` | 503 | `/api/admin/unlock` when no admin PIN is set |
| `wrong_pin` | 403 | `/api/admin/unlock` |
| `not_found` | 404 | unknown API path, unknown saved game |
| `server_error` | 500 | unexpected failure (logged as one JSON line) |

## HTTP routes
| Method and path | Who | Success | Notes |
|---|---|---|---|
| GET `/api/health` | anyone | 200 `{ok, service, protocol, release, at}` | 503 if D1 fails |
| POST `/api/auth/register` | anyone | 201 `{id, username, displayName}` + session cookie | Rate limited per IP |
| POST `/api/auth/login` | anyone | 200 + session cookie | Rate limited per username and IP |
| POST `/api/auth/logout` | anyone | 200 | Clears the cookie |
| GET `/api/auth/me` | signed in | 200 `{id, username, displayName}` | 401 otherwise |
| GET `/api/auth/google` | anyone | 302 to Google | 503 unless both Google values are set |
| GET `/api/auth/google/callback` | Google | 302 back to the app | |
| GET `/api/account/games` | signed in | 200 page of up to 10 saved games | `?before=<ms>` for older pages |
| POST `/api/account/games/remove` | signed in | 200 `{ok}` | Body `{id}`; unlinks only the caller |
| POST `/api/account/delete` | signed in | 200 `{ok}`, cookie cleared | Body `{confirm:"DELETE"}`. Other players keep their history with the name (owner decision) |
| GET `/api/rooms/:code` | signed in | 200 `{exists}` | 400 `bad_room_code` for an invalid code |

## WebSocket
- `GET /ws/:code?v=<protocol>` with an Upgrade header, signed in or as a guest with a seat token.
- The client sends `v`; a client that sends none is from before versioning and is accepted.
- The server refuses a protocol version it does not support with 426 `upgrade_required` (the client should reload).
- Messages are JSON. Client-to-server types: `ClientMessage` in `packages/shared/src/index.ts`. Server-to-client: `ServerMessage` in the same file.
- Without an Upgrade header: 426 `expected_websocket`.

## Contract source
There is no OpenAPI file. This document and the code are the contract. The tests `apps/server/src/error-shape.test.ts` and `apps/server/src/account-data.test.ts` check the error shapes and the account routes.

Game-room errors inside the socket (for example `not_allowed`) are WebSocket messages of type `error`, not HTTP responses.
