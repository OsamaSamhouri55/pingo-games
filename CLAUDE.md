# Pingo — project rules

Source of truth: PLAN.md. Read it before writing code. Build one milestone at a time, in order.
Project status: docs/PROGRESS.md (read first, update at the end of each session).

## Rules
- **Free tier only.** Cloudflare Workers Free features only: Pages, Workers, SQLite-backed Durable Objects, D1. Never add a paid service or anything needing a credit card. If something seems to need one, stop and ask.
- **The server is the referee.** Game logic runs in the Room Durable Object. Clients send intents; the server validates. Never trust the client.
- **Hidden info never leaves the server unless the viewer may see it.** Every message is built per connection via `hostView`, `playerView(playerId)` or `spectatorView`. Tests must prove a player cannot receive another player's role, hand or vote.
- **Game logic is pure TypeScript** in `packages/engine` and `packages/games/*`. No DOM, no Cloudflare APIs, no `Math.random()` (use the seeded RNG).
- **Every UI string goes through i18n** (`ar` and `en`). Layouts must work in RTL and LTR.
- **Mobile-first player UI:** tap targets min 48px, readable in a dim room, works on cheap Android and iPhone Safari/Chrome.
- **TV UI readable from 3 metres:** large type, high contrast.
- **Tests:** Vitest for engine and game rules; Playwright multi-browser (1 host + several phones) for each game's happy path.
- **Small commits**, one feature each. Keep README.md updated (run, test, deploy).
- Don't copy copyrighted art or text. Credit Secret Hitler as its licence requires.
- Build for the long-term vision (PLAN.md section 9). Don't build online mode, accounts or a board-game editor yet, but never make a choice that blocks them.

## Design skills
For any UI, load the matching installed skills (impeccable; taste-skill for pages/screens; Emil skills for polish and motion; break-ui before calling a screen done).
