# Pingo — design brief (whole product, UX discovery)

**Users:** Host (one friend who sets up the game on a shared TV or laptop and runs the room) · Players (friends on their own phones, some arriving late or remote) · Spectators (watch the TV view from a phone).
**Job:** When a group gathers and wants to play a party game together, they want to get everyone into one room quickly, so they can play without anyone needing an account or a manual.
**Platforms:** Responsive web (phones: Safari and Chrome on iPhone, cheap Android; TV or laptop for the host screen) · breakpoints 390 · 768 · 1440 · TV view readable from 3 m.
**Languages:** Arabic-first (RTL, default), English toggle per device · numerals: to be confirmed with the owner (not yet decided in PLAN.md).
**Success metric:** Players join in one try: share of invited people who are seated in the room without help or retries. Target: [Research needed: current baseline; no analytics data in the repo yet].
**Constraints:**
- Free tier only (Cloudflare Pages, Workers, Durable Objects, D1). No paid service.
- Server is the referee: clients send intents; hidden roles, hands and votes never reach the wrong viewer.
- No player accounts. Players type a name each time; reconnect is by a token kept on the device.
- Rooms: 4-letter code (no O/0, I/1), large QR code on the TV, join at `/join/:code` or typing the code at `/`.
- Modes per game: shared screen + phones / phones only / one device passed around. Games that need a screen keep it.
- Remote friends join by the same link and can watch the TV view on their phone.
- Voice happens outside the app.
- Platform shell plus one theme per game.
**Brand / system:** Existing tokens at `design-tokens.json` in the repo root (to be confirmed as the product's source of truth before screens are designed). Brand look: neutral dark shell, one accent, per-game themes.
**Out of scope (this discovery):** Online public rooms and accounts (later, PLAN §9). The Game Builder's internal editor. Marketing pages. Admin screens beyond what hosts touch.
**Assumptions to validate:**
- Most hosts already have the group together in one room when they start, so QR scan is the main join path (Assumed).
- Players who fail to join usually fail at the code or name step, not at the QR scan (Assumed; no data yet).
- A late-arriving player is common enough to design a mid-game join (Assumed).
- The TV has no keyboard; the host uses a phone next to it for input if needed (Assumed).
