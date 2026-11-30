# Pingo HTTP and WebSocket API

Written for: the developers who change the server or the web app, and for a future mobile app.

## Errors (one shape for every route)
Every error is JSON `{ "error": "<code>" }` with the HTTP status. The web app matches on the code, so the codes are part of the contract: do not rename them without changing the web app in the same release.

| Code | Status | Where |
|---|---|---|
| `not_logged_in` | 401 | account routes |
| `login_required` | 401 | `/ws/:code`, `/api/rooms/:code` |
| `bad_request` | 400 | account routes (missing or wrong body) |
| `confirm_required` | 400 | `/api/account/delete` without `{"confirm":"DELETE"}` |
| `bad_username` | 400 | register |
| `bad_password` | 400 | register |
| `username_taken` | 409 | register |
| `wrong_credentials` | 401 | login (same answer for a wrong username or password) |
| `too_many_attempts` | 429 | login and register rate limits |
| `bad_state` | 400 | Google callback (state did not match) |
| `google_not_configured` | 503 | Google routes when the client ID or secret is missing |
| `google_exchange_failed` | 502 | Google callback |
| `google_userinfo_failed` | 502 | Google callback |
| `bad_room_code` | 400 | `/ws/:code`, `/api/rooms/:code` |
| `expected_websocket` | 426 | `/ws/:code` without an Upgrade header |
| `not_found` | 404 | unknown route, unknown saved game |
| `server_error` | 500 | unexpected failure |

## HTTP routes
| Method and path | Who | Success | Notes |
|---|---|---|---|
| GET `/api/health` | anyone | 200 `{ok, service, at}` | Checks D1 only |
| POST `/api/auth/register` | anyone | 201 `{id, username, displayName}` + session cookie | Rate limited per IP (SEC-004) |
| POST `/api/auth/login` | anyone | 200 + session cookie | Rate limited per username and IP |
| POST `/api/auth/logout` | anyone | 200 | Clears the cookie |
| GET `/api/auth/me` | signed in | 200 `{id, username, displayName}` | 401 otherwise |
| GET `/api/auth/google` | anyone | 302 to Google | 503 unless both Google values are set |
| GET `/api/auth/google/callback` | Google | 302 back to the app | |
| GET `/api/account/games` | signed in | 200 list of up to 10 saved games | No paging yet |
| POST `/api/account/games/remove` | signed in | 200 `{ok}` | Body `{id}`; unlinks only the caller |
| POST `/api/account/delete` | signed in | 200 `{ok}`, cookie cleared | Body `{confirm:"DELETE"}`. Other players keep their history with the name (owner decision) |
| GET `/api/rooms/:code` | signed in | 200 `{exists}` | 400 `bad_room_code` for an invalid code |

## WebSocket
- `GET /ws/:code` with an Upgrade header, signed in. Messages are JSON. The client-to-server types are in `packages/shared/src/index.ts` (`ClientMessage`); the server-to-client types are `ServerMessage` in the same file.
- Without an Upgrade header: 426 `expected_websocket`.
- Protocol version: not yet implemented (see OPS-005 in the assurance run).

## Contract source
There is no OpenAPI file. This document and the code are the contract. The tests in `apps/server/src/api-contract.test.ts` and `apps/server/src/http.test.ts` check the refusal codes.
