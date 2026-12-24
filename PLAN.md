# Pingo (بينجو) — Party Games Platform: Build Plan

> **For Claude Code:** This file is the source of truth for the project. Read it fully before writing code. Build **one milestone at a time**, in order. Finish each milestone's acceptance criteria and tests before moving on, then stop and summarise what was built so the owner can test it at a real gathering. If a rule here is ambiguous, ask the owner instead of guessing.

---

## 0. How the owner uses this file

1. Create an empty folder `pingo/`, put this file in it as `PLAN.md`.
2. Open Claude Code in that folder and say:
   *"Read PLAN.md. Start with Milestone −1 (server and domain setup), then build Milestone 0. Stop when each milestone's acceptance criteria pass."*
3. After each milestone: test it with friends, then say *"Build Milestone N."*
4. Copy the "Rules for Claude Code" (section 2) into `CLAUDE.md` at the start, so every session follows them.

---

## Decisions agreed so far

| Topic | Decision |
|-------|----------|
| **Name** | **Pingo (بينجو)**: short, playful, sounds like "Bingo" (most Arabic speakers say P as B, which still fits). Check that no game or app already uses the name before any public launch. |
| **Domain** | **pingoapp.me**, which the owner already owns. The platform lives at the root (`pingoapp.me`). No new domain is bought. Backup option if a new name is ever needed: **yallasahra.com** (about $10/yr on Spaceship, checked Nov 2026). |
| **Hosting** | Cloudflare free plan only (Pages + Workers + SQLite-backed Durable Objects + D1). Going over a free limit makes requests fail; it never charges. |
| **Contabo VPS** | Not needed for Pingo. The old VPS is suspended (unpaid); the owner asked Contabo support to cancel it. The paused project on it is not being kept. |
| **Only running cost** | Renewing pingoapp.me (about $15.50/yr at Spaceship's renewal price; depends on the owner's registrar). |
| **Language** | Arabic (RTL, default) + English toggle. |
| **Players** | No accounts: type a name each time; same room, sometimes remote friends. |
| **Modes** | The host chooses per game: shared screen + phones / phones only / one device passed around. Games that need a screen keep it. |
| **Narrator** | The host chooses per game: app narrates or human narrator. |
| **Questions** | Starter packs + the owner's own (admin page). No AI-generated questions. |
| **New games** | Both: Claude Code adds modules, and an in-app builder for simpler variants. |
| **Look** | Shared platform shell + its own theme per game. |
| **Admin** | The owner only, protected by a PIN. |
| **Vision** | Private for friends now; online mode, more games and our own board-game versions later (section 9). |
| **Future game idea** | A **Bingo** game as Pingo's signature game (party bingo with Arabic/English themes; numbers or picture cards, TV draws, phones hold cards). Not in V1. |

---

## 1. Product summary

**Pingo** is a web platform for playing party games and board games together.

**Long-term vision:** always have a place to play with friends and other people. Today it is private, for one group of friends at gatherings. Later it may get an **online mode** (public rooms, playing with people you don't know), keep adding **new games**, and include **our own versions of board games**. V1 builds only the private version, but section 9 lists the decisions that must be made now so those later steps don't need a rewrite.

- A **shared screen** (TV or laptop) shows the public game state. **Each player uses their phone** for private info and actions.
- Some games can also run **phones-only** (one phone acts as host) or **on one device passed around**. The host chooses the mode **before each game**. Games that need a shared screen keep it.
- **Remote friends** can join from anywhere with the room link. They play on their phone and can switch their phone to the **TV view** to watch the shared screen. Voice happens outside the app (WhatsApp call, etc.).
- **Bilingual:** Arabic (RTL, default) and English, switchable at any time per device.
- **Accounts (updated 28 Nov 2026):** players log in with a username and password, or with Google. A logged-in player's finished games are saved and their question history is kept, so questions don't repeat for them. Players who don't log in still play; their games aren't saved and their questions are only kept from repeating within that one game.
- **Admin PIN:** only the owner can edit question packs, lists, locations and custom game definitions.
- **100% free hosting** on Cloudflare's free plan. No paid services, ever.
- **Each game has its own visual theme** inside a shared platform shell.

### Games in scope

| # | Game | Type | Inspired by |
|---|------|------|-------------|
| 1 | **Mafia (مافيا)** with the group's house roles | Individual, hidden roles | Mafia / Werewolf |
| 2 | **Al-Dakheel (الدخيل)** | Individual, one hidden spy | Spyfall |
| 3 | **Seen Jeem (سين جيم)** | Teams, trivia | Classic Arab TV quiz + Jeopardy board |
| 4 | **Fill the List (عبّي القائمة)** | Individual or teams, list trivia | Sporcle Party |
| 5 | **Secret Hitler** | Teams, hidden roles | Secret Hitler (CC BY-NC-SA 4.0) |
| 6 | **Amman Deal (عمّان ديل)** | Individual, card game | Monopoly Deal (official rules, own names/art) |
| 7 | **Souq Thieves (حرامية السوق)** | Secret pairs, social deduction | Original design, inspired by Gilt but simpler |
| 8 | **Game Builder** | In-app builder for custom variants and content | — |

---

## 2. Rules for Claude Code (copy into CLAUDE.md)

- **Free tier only.** Use only Cloudflare Workers Free features: Pages, Workers, **SQLite-backed** Durable Objects, D1. Never add a service, plan or feature that costs money or needs a credit card. If something seems to need one, stop and ask.
- **The server is the referee.** All game logic runs in the Room Durable Object. Clients send *intents*; the server validates and updates the state. Never trust the client.
- **Hidden information never leaves the server unless the viewer may see it.** Every message is built per connection through `hostView`, `playerView(playerId)` or `spectatorView`. Add tests proving a player cannot receive another player's role, hand or vote.
- **Game logic is pure TypeScript** in `packages/engine` and `packages/games/*`. No DOM, no Cloudflare APIs, no `Math.random()` (use the seeded RNG passed in). That keeps everything unit-testable.
- **Every UI string goes through i18n** (`ar` and `en`). No hard-coded text. Layouts must work in RTL and LTR.
- **Mobile-first player UI.** Big tap targets (min 48px), readable in a dim room, works on cheap Android phones and iPhones (Safari, Chrome).
- **TV UI is readable from 3 metres:** large type, high contrast, no essential info in small text.
- **Tests:** Vitest for engine and game rules (aim for every rule in this file), plus Playwright multi-browser tests (1 host + several phones) for each game's happy path.
- **Small commits**, one feature each. Keep README.md updated with how to run, test and deploy.
- Don't copy copyrighted art or text. Credit Secret Hitler as required by its licence.
- **Build for the long-term vision (section 9).** Don't build online mode, accounts or a board-game editor yet, but never make a choice that blocks them. When in doubt, follow section 9.1.

---

## 3. Tech stack and architecture

### Stack
- **Monorepo:** pnpm workspaces, TypeScript everywhere.
- **Frontend:** React + Vite + TypeScript, Tailwind CSS, `react-router`, `i18next` (RTL via `dir` on `<html>`), Framer Motion for animations, Howler.js for sound effects. QR codes via a small QR library.
- **Backend:** Cloudflare Worker (router + REST for admin/content) + **Durable Object `Room`** (one per room code) using the **WebSocket Hibernation API**, so idle rooms cost nothing.
- **Database:** Cloudflare **D1** for content and saved data.
- **Validation:** `zod` schemas shared between client and server for every message.
- **Hosting:** Cloudflare Pages (frontend) + Worker. The site lives at `pingoapp.me` (the Worker can use `pingoapp.me/api/*` and `/ws/*` routes on the same domain, or `api.pingoapp.me`). Until the domain move in Milestone −1 is done, use the free `*.pages.dev` / `*.workers.dev` URLs.

### Folder structure
```
pingo/
  apps/
    web/                 # React app: /, /host, /play, /join/:code, /admin
    server/              # Worker + Room Durable Object + D1 migrations
  packages/
    shared/              # protocol types, zod schemas, constants
    engine/              # generic game engine: phases, timers, votes, RNG, view filtering
    games/
      mafia/
      dakheel/
      seen-jeem/
      fill-the-list/
      secret-hitler/
      amman-deal/
      souq-thieves/
      custom/            # interpreter for builder-made games
    ui/                  # shared React components (buttons, timers, vote UI, cards)
    content/             # starter packs (JSON) seeded into D1
  PLAN.md
  CLAUDE.md
```

### The game module contract
```ts
interface GameModule<State, Config, Action> {
  id: string;
  name: { ar: string; en: string };
  minPlayers: number; maxPlayers: number;
  teamMode: "individual" | "teams" | "pairs";
  supportedModes: Array<"screen" | "phones-only" | "pass-and-play">;
  requiresScreen: boolean;            // if true, the mode question is skipped
  defaultConfig: Config;              // house rules / options the host can change
  configSchema: ZodSchema<Config>;    // drives the settings form automatically
  setup(players: Player[], config: Config, rng: Rng): State;
  actions: Record<string, (state: State, actor: PlayerId, payload: unknown, ctx: Ctx) => State>;
  onTimer?(state: State, timerId: string, ctx: Ctx): State;
  hostView(state: State): HostView;          // TV: public only
  playerView(state: State, id: PlayerId): PlayerView;  // phone: own private info
  spectatorView(state: State): HostView;     // remote friends watching
  narration?(state: State): NarrationCue[];  // lines/sounds for auto-narrator
  result(state: State): GameResult | null;
}
```

The **platform** (engine + Room DO) owns rooms, the lobby, teams, timers (DO alarms), reconnects, the mode choice, pass-and-play hand-off screens, the narrator mode and spectators. A game module only owns its rules and views.

### Shared building blocks (`packages/engine` + `packages/ui`)
Secret role reveal, secret vote / nomination, team assignment (random or manual), private hand of cards, buzzer, countdown timer, scoreboard, "pick a player" selector, private reveal (hold to view), phase announcer, sound cues. The builder (M8) reuses these.

**Board-game primitives** (design the types now, implement as needed starting with Amman Deal): `Deck` (draw, shuffle, discard pile, deal, peek), `Hand`, `Zone` (a named area that holds cards/tokens, public or private), `Board` (grid or graph of spaces with adjacency), `Token` / `Piece` (owner, position), `Dice` (seeded), `Resource` counters (money, gold, points), `TurnOrder` (clockwise, skip, reverse, simultaneous phases), `Track` (score or policy tracks like Secret Hitler's). Future board games are built from these, both by Claude Code and, later, in the builder.

### Real-time protocol
- Client → server: `join {roomCode, name, token?}`, `action {type, payload}`, `host {command}` (start, pause, skip timer, kick, end game), `ping`.
- Server → client: `view {…}` (the full filtered view for that connection after every change; simple and robust), `toast`, `narration`, `error`.
- State is saved to Durable Object storage after every change, so a hibernated or restarted room resumes exactly where it was.
- Rooms expire after 12 hours of inactivity.

---

## 4. Platform features (Milestone 1)

### Rooms and joining
- **Create room** on the TV/laptop (`/host`) → 4-letter code (no confusing letters: O/0, I/1) + a big **QR code** + the join URL.
- **Join** on a phone (`/join/ABCD` or type the code at `/`) → type a name (2–20 characters, Arabic or Latin, emoji allowed) → pick an avatar colour/icon.
- Duplicate names get a number appended. The host can **kick** a player and **reorder** seats.
- **Reconnect:** the token is stored in `localStorage`; reopening the page rejoins the same seat. A player who has dropped shows as greyed out on the TV and doesn't block timers (a configurable "wait for reconnect" pause).
- **Phones-only mode:** the room creator's phone becomes host and its screen splits into "Table" (public view) and "Me" (private view) tabs.
- **Remote friends:** same join link. Their phone has an extra **"TV view"** tab showing `spectatorView`. They're flagged "remote" in the lobby.
- **Spectators:** can join without a seat (e.g. late arrivals) and only see the TV view.

### Lobby and game choice
- The host screen shows the game library (cards with theme art, player count, duration, team/individual).
- Choosing a game opens:
  1. **Mode question** (only if `requiresScreen` is false): *Shared screen + phones* / *Phones only* / *One device passed around*. Unsupported modes are hidden.
  2. **Settings form**, generated from `configSchema` (house rules, timers, packs, rounds).
  3. **Teams** (team games): random split, manual drag, or captains pick.
  4. **Narrator** (hidden-role games): *App narrates* or *Human narrator*. Human narrator → one player becomes the narrator (no role) with a dashboard that sees everything.
- Saved **presets** per game (e.g. "Our Mafia rules") stored in D1.

### Pass-and-play (one device)
- Before any private info: full-screen "Pass to **Name**, tap when only you are looking", then reveal, then "Tap to hide and pass to **Next**".
- Secret actions (night actions, votes) are collected the same way, one player at a time.

### Auto-narrator
- The TV shows big phase cards ("The city sleeps…", "Mafia, wake up") with sound cues and background music per theme.
- Optional spoken narration: **pre-written Arabic and English lines**, played with the browser's Web Speech API when a voice for that language exists, otherwise text + sound only. A "Narrator voice on/off" toggle.
- During night phases every phone shows the same "night" screen with the same tap count, so nobody can tell who's acting by watching phones. Players without a night action tap a dummy "I'm asleep" button.

### Language and themes
- An **ع / EN** toggle on every screen, remembered per device. The TV and phones can use different languages.
- A platform shell theme (neutral dark with one accent colour) plus **one theme per game** (colours, fonts, backgrounds, sounds) loaded when the game starts. Arabic font: e.g. *IBM Plex Sans Arabic* or *Cairo*; Latin: a matching sans. Check contrast for WCAG AA.

### Admin (PIN)
- `/admin` asks for the PIN. The PIN is stored as a Worker secret `ADMIN_PIN`; a successful login sets a signed HTTP-only cookie (7 days). Lock out for 10 minutes after 5 wrong attempts from one address, and for an hour after 50 wrong attempts from all addresses together. The PIN must be at least 10 characters (SEC-021).
- Admin areas: question packs, lists, Al-Dakheel locations, Amman Deal card names, Mafia role text, game presets, custom games (M8), room cleanup.
- Players never need the PIN to play.

### Database (D1) — from day one
```
packs            (id, game, name_ar, name_en, category, is_starter, created_at)
questions        (id, pack_id, type['mcq'|'open'], text_ar, text_en, answer_ar, answer_en, aliases_json, options_json, difficulty 1-5, points)
lists            (id, pack_id, title_ar, title_en, answers_json)   -- for Fill the List: [{ar, en, aliases[]}]
locations        (id, pack_id, name_ar, name_en, roles_json)         -- for Al-Dakheel
presets          (id, game, name, config_json, created_at)
custom_games     (id, name_ar, name_en, template, definition_json, created_at, updated_at)
game_history     (id, game, room_code, players_json, winners_json, started_at, ended_at)  -- reserved, never written; finished games go to saved_games (BIZ-014)
admin_attempts   (ip_hash, count, locked_until)
```
- Live game state lives in the Durable Object, **not** in D1. D1 only stores content and finished-game history.
- Seed the starter packs from `packages/content` with a migration script.

### Milestone 1 acceptance
- Host on a laptop, 4 phones join by QR; refresh a phone mid-lobby → it rejoins the same seat.
- Language toggle works everywhere, RTL looks correct.
- A remote browser in another network joins and sees the TV view.
- The admin PIN works and wrong-PIN lockout works.
- A dummy "test game" module runs end to end in all three modes.

---

## 5. Game specs

### 5.1 Mafia (مافيا) — the group's house rules

**Players:** 6–20. **Modes:** screen, phones-only, pass-and-play. **Narrator:** app or human (host chooses).

**Mafia team** (they know each other; they wake together):
| Role | Ability |
|------|---------|
| **Mafia (مافيا)** | Votes with the Mafia team on who to kill each night. |
| **Secret Mafia (شيخ المافيا)** | Part of the Mafia team. When the Sheikh checks him, the result is **"Not Mafia"**. |
| **Mafia Jack (ولد المافيا)** | Each night chooses one player to be **silenced for the whole next day**: can't talk (shown on the TV and the player's phone), and by default **can't vote** (config: `silencedCanVote`, default false). Config: can't silence the same player two nights in a row (default on). |

**Citizen team:**
| Role | Ability |
|------|---------|
| **Sheikh (الشيخ)** | Each night checks one player: privately learns **Mafia / Not Mafia**. Secret Mafia shows as Not Mafia. |
| **Queen (البنت) — doctor** | Each night protects one player from the Mafia kill. Host-configurable: `queenSelfSave`: never / once per game / always (default once); `queenSameTargetTwice`: allowed or not (default not). |
| **Sniper (القنّاص)** | **One bullet per game**, used at night (optional each night). If the target is Mafia team → the target dies. If the target is a citizen → **both the target and the Sniper die**. Config: whether the Queen's protection blocks the Sniper's bullet (default **no**). |
| **Citizen Jack (ولد المواطنين)** | When he leaves the game, he immediately chooses one player to take out with him. Host-configurable `jackTrigger`: voted out only / voted out or killed at night (default: either). |
| **Citizen (مواطن)** | No ability; votes in the day. |

**Role setup:** the host picks how many of each role, or presses **"Suggest"** for a balanced setup for the player count (about 1 Mafia-team member per 3–4 players; special roles turn on as numbers grow). The settings form shows a warning if it looks unbalanced.

**Night order** (actions are collected in parallel, then resolved in this order):
1. Mafia Jack picks the silence target.
2. Mafia team picks the kill target (majority of living Mafia-team members; ties broken by a second vote, then at random).
3. Queen picks a protect target.
4. Sheikh picks a check target → result sent to the Sheikh's phone only.
5. Sniper optionally shoots.
6. **Resolve:** kill blocked if protected; sniper result applied; Jack triggers if he died (he picks immediately, while still on the night screen); silence applied to the next day.

**Day:**
1. The TV announces who died (or "Nobody died"). Config `revealRoleOnDeath`: none / team only / full role (default **none**).
2. The silenced player is shown with a 🤐 badge.
3. Discussion timer (default 4 min; host can extend or skip).
4. Nominations: players nominate on their phones; nominees need a second (config).
5. Defence: each nominee gets 30s on the TV timer.
6. Vote: secret simultaneous vote on phones, revealed together on the TV. A majority of living voters eliminates; ties → config: revote between the tied / nobody dies (default revote once, then nobody).
7. If the eliminated player is Citizen Jack and the trigger allows → he picks a player.

**Win:** citizens win when every Mafia-team member is dead. Mafia wins when Mafia-team members are ≥ living citizens.

**Dead players:** their phone switches to a ghost view. Config `deadSeeRoles` (default true), so the dead can enjoy watching.

**Human narrator mode:** the narrator's phone shows every role, the night choices as they come in, and "Resolve night" / "Start vote" buttons. The app still enforces the rules and does the counting.

**Theme:** noir city at night: deep navy/black, red accents, rain ambience, a jazz sting on phase changes.

**Tests must cover:** Secret Mafia check result, Queen blocking a kill, Queen rules per config, Sniper hitting Mafia vs citizen (both die), Jack triggers per config (incl. Jack killed by the Sniper), silence blocking voting, win checks after night and after day, and that no non-Mafia player ever receives Mafia identities.

### 5.2 Al-Dakheel (الدخيل) — word variant (as built)

**Players:** 3–12. **Modes:** screen, phones-only, pass-and-play.
- The host picks a word category. Every player except the spies gets the same **secret word**. The spies get only "You are the spy" and no word. The host chooses 1 or more spies, with at least two non-spies.
- Discussion timer: default 2 min, host can set 1 to 15 min. Players take turns asking each other questions out loud. The app suggests who asks first and each turn's speaker. The "who asked whom" buttons are not built.
- **The host opens a vote** on the phones. Each player names one suspect and can change it until the reveal. A player is eliminated only with more than half of the votes cast. If the eliminated player is a spy, the citizens win. Otherwise (wrong person, a tie, or no majority) the spies win.
- The host reveals the spies, the word, the vote count and the winner. Each round has one winner, and there is no scoring.
- Content: 6 word categories in Arabic and English.
- **Not built, possible later:** a locations-and-roles variant, a spy guess with a stopped clock, multi-round scoring (2/4 points for the spy, 1 plus 2 for the civilians), and an admin editor for locations.
- **Theme:** retro spy agency: dark green and brass, typewriter font accents.

### 5.3 Seen Jeem (سين جيم) — mixed format

**Players:** 2–10 teams (or individuals). **Requires a shared screen** in "screen" mode; in phones-only mode the host phone shows the board and the TV view can be cast.
A game is a sequence of rounds the host picks (default all three):
1. **Quick-fire round:** the question appears on the TV; teams **buzz on their phones** (fastest buzz locks the others out, with a server-timestamp tie-break). MCQ questions: the buzzing team picks an option on the phone (auto-judged). Open questions: they answer out loud and the host taps ✅/❌. Wrong → other teams can buzz again. 10–15 questions.
2. **Board round:** a grid of **6 categories × 5 values (100–500)**. Teams take turns picking a cell. The picking team answers first (30s); wrong → steal chance for the other teams by buzzer. Optional "double" cells.
3. **Final question (optional):** each team secretly wagers part of its points on its phone, then answers one hard question.
- The **judge** for open answers is the host (or a chosen non-playing judge). The judge's phone shows the correct answer.
- Content: a pack picker per game. **Starter packs:** at least **300 questions** in Arabic (with English translations) across: general knowledge, Jordan & the Levant, Arabic language & proverbs, geography, history, science, sports, food, Arabic movies/series & music (facts, not lyrics), tech, "guess the number". Mark each question's difficulty. **The owner reviews the starter packs before use;** Claude Code must flag any fact it isn't sure about.
- Admin: add/edit/import packs (CSV import with columns matching the `questions` table).
- **Theme:** bright TV game show: purple and gold, stage lights, a buzzer sound per team.

### 5.4 Fill the List (عبّي القائمة) — Sporcle Party style

**Players:** 2–12, individual or teams. **Requires a shared screen.**
- Each round shows a **list challenge** on the TV: e.g. *"Name the 12 governorates of Jordan"*, with hidden answer slots.
- Modes (host picks):
  - **Turn elimination:** players/teams take turns naming one answer within 15s. Correct → the slot is revealed and +1 point; wrong, repeated or timeout → a strike (3 strikes = out for this list). The last one standing gets a bonus.
  - **Team race:** all teams type answers on their phones for 90s; each correct unique answer scores; the TV reveals answers live with the team colour.
- **Answer matching:** normalise Arabic (remove diacritics and tatweel; unify أ/إ/آ→ا, ة→ه, ى→ي) and English (lower case, trim, remove "the"), then match against answers + aliases with small typo tolerance (Levenshtein ≤ 1 for words of 5+ letters). The host/judge can override any result.
- At the end of a list, the TV reveals all the missed answers.
- Starter content: **60 lists** (Arabic + English), mixing local and general topics.
- **Theme:** neon quiz: black background, bright cyan/pink tiles that flip on reveal.

### 5.5 Secret Hitler

**Players:** 5–10. **Modes:** screen, phones-only, pass-and-play. **Narrator:** app or human.
Implement the official rules:
- Roles by count: Liberals / Fascists / Hitler (5p: 3L 1F+H; 6p: 4L 1F+H; 7p: 4L 2F+H; 8p: 5L 2F+H; 9p: 5L 3F+H; 10p: 6L 3F+H). Fascists know each other and Hitler; Hitler knows the Fascists only in 5–6 player games.
- Deck of 17 policies (6 Liberal, 11 Fascist), reshuffled when fewer than 3 remain.
- Each round: the presidency rotates → the President nominates a Chancellor (term limits: the last elected President and Chancellor are ineligible; with 5 players alive only the last Chancellor is) → everyone votes Ja/Nein on their phones, revealed together → if passed: the President secretly draws 3 and discards 1 → the Chancellor enacts 1 of 2. If it fails: the election tracker advances; at 3 the top policy is enacted automatically (no power) and term limits reset.
- Presidential powers on the Fascist track according to player count (5–6: peek at 3rd, execution at 4th and 5th; 7–8: investigate at 2nd, special election at 3rd, executions; 9–10: investigate at 1st and 2nd, special election, executions). Investigation shows the **party** only.
- Veto power unlocks after 5 Fascist policies.
- Win: Liberals with 5 Liberal policies or by executing Hitler; Fascists with 6 Fascist policies or by electing Hitler Chancellor after 3+ Fascist policies.
- **Credit screen:** "Based on Secret Hitler by Goat, Wolf & Cabbage, licensed CC BY-NC-SA 4.0" in the game's info. Non-commercial private use only. Use original artwork; config option `theme`: *classic names* or *neutral names* ("Secret Tyrant", Loyalists vs Plotters) for anyone who prefers it.
- **Theme:** 1930s poster style with muted reds, cream and black. Original art only, no real historical symbols.
- **Tests:** every power per player count, term limits, the chaos rule, veto, all win conditions, and that the drawn and discarded policies are visible only to the President/Chancellor.

### 5.6 Amman Deal (عمّان ديل) — Monopoly Deal rules, own theme

**Players:** 2–5 (6+ with two decks: config). **Modes:** screen (TV shows everyone's bank and property sets; phones hold hands) and phones-only. Pass-and-play is not supported (too many private-hand interruptions).
- Implement the **official Monopoly Deal rules and deck composition** (106 playable cards: money, properties, property wildcards, action cards, rent cards). Before coding, Claude Code lists the full deck it will use and the rules interpretation (e.g. what happens when a wildcard is used to pay a debt, Just Say No chains, house/hotel on a full set only, a 7-card hand limit at end of turn) in `games/amman-deal/RULES.md` for the owner to confirm.
- Turn: draw 2 (5 if your hand is empty), play up to 3 cards, discard down to 7.
- Win: the first player with **3 complete sets** of different colours.
- Payment flow: the payer chooses which bank/property cards to pay with (no change given), and targets respond with **Just Say No** within a 10s window on their phone.
- **Rename everything to Amman:** the 10 property colours become Amman areas (e.g. Abdoun, Dabouq, Jabal Amman, Rainbow Street, Downtown/Balad, Sweifieh, Shmeisani, Khalda, Tla' Al-Ali, Marj Al-Hamam), each set with real-sounding street/landmark names; railways → "Bus stations", utilities → "Water / Electricity". Action cards get Arabic names (e.g. Deal Breaker → "خربتها", Just Say No → "لا يعني لا", It's My Birthday → "عيد ميلادي"). Names are editable in admin.
- Money in **JD**.
- **Theme:** warm Amman sunset: beige stone, terracotta, white-stone buildings, and card designs Claude Code creates in SVG.
- **Tests:** every action card, rent with wildcards and houses/hotels, payments with no money (pay with properties), Just Say No counter-chains, win detection, deck reshuffle.

### 5.7 Souq Thieves (حرامية السوق) — original, simpler than Gilt

**Players:** 5–10 (with an odd number, one player plays solo with a 1.5× gold bonus at the end). **Duration:** ~20–25 min. **Requires phones** (screen or phones-only).
**Idea:** you're secretly paired with a partner. Earn gold together, secretly steal from others, and at the end try to expose the other pairs. Keep it simple: two night actions, no complicated info.

**Setup:** random secret pairs; each phone shows your partner. Everyone starts with 5 gold. 3 rounds.

**Each round:**
1. **Souq challenge (2 min):** a quick mini-game on the phones; each pair's combined result counts. Rotate between: *tap race* (most taps in 10s), *quick question* (MCQ from Seen Jeem packs), *reaction* (tap when the lamp lights). The top pair gets 10 gold to its pot, second 6, the rest 3.
2. **Split:** each partner secretly chooses **Share** or **Grab**.
   - Both Share → split equally.
   - One Grabs → the grabber takes all.
   - Both Grab → each gets a quarter; half the pot is lost to the souq.
   - Partners only see the result on their own phones; the TV only shows "The pots have been split".
3. **Night:** everyone secretly chooses one:
   - **Steal:** pick a player → take 3 gold from them (if they have it).
   - **Guard:** you can't be stolen from tonight, and you learn who tried to steal from you.
   - Several thieves on the same victim each take 2 instead of 3.
4. **Morning:** the TV shows who **lost** gold (not who stole) with a sad coin animation. 2 minutes of talking, accusing and lying.

**Finale — the Judge of the Souq:** each player secretly names the pairs they believe exist (pick a partner for each other player in a simple matching UI). For each pair: if **more than half** of the other players correctly matched them, that pair loses **half** its combined gold. The pair with the most combined gold wins; the TV reveals the pairs one by one with drama. Steals and grabs are revealed at the end in a recap timeline.

**Config:** rounds 2–4, starting gold, steal amount, discussion timer.
**Theme:** Arabian night market: lanterns, deep blue sky, gold coins, oud sting on phase changes.
**Tests:** split outcomes, steal/guard resolution incl. multiple thieves, guard info only on the victim's phone, finale exposure maths, solo player bonus.

### 5.8 Game Builder (Milestone 8)

Two ways to make new games:
1. **Claude Code** (any time): the owner describes a new game; Claude Code adds a new module in `packages/games/` following the contract in section 3. Keep a `packages/games/_template/` with a minimal example and a README explaining the steps.
2. **In-app builder** (`/admin/builder`, PIN required), with three templates that save a JSON definition to `custom_games` and run through `packages/games/custom`:
   - **Hidden-role game:** define teams (name, colour, win condition from a list: eliminate team X / survive N rounds / reach parity), roles (name, team, description, knows-teammates yes/no, and up to 2 abilities from a block library: *kill*, *protect*, *check team*, *appear as other team*, *silence*, *revenge on death*, *one-time use*, *both die if wrong target*), phases (night/day order), voting rules and timers. Mafia's house roles should be expressible this way, as a test of the builder.
   - **Quiz game:** pick rounds (quick-fire / board / final wager / list race), packs, scoring and timers.
   - **Word / spy game:** custom location or word packs with the Al-Dakheel rules, or a word variant (all get a word, the outsider gets a similar word).
   - A **preview** that simulates the game with bot players before saving. Validation stops impossible setups (e.g. no win condition).

---

## 6. Milestones

| Milestone | Scope | Done when |
|-----------|-------|-----------|
| **M−1 — Server and domain (do first)** | See section 6.1 | pingoapp.me's DNS is on Cloudflare (Contabo cancellation is with Contabo support) |
| **M0 — Setup** | Monorepo, lint/format, Vitest, Playwright, Worker + Room DO hello-world WebSocket, D1 database + migrations, deploy to `*.pages.dev` / `*.workers.dev`, README | A phone and a laptop exchange a live message through the deployed Worker |
| **M1 — Platform** | Section 4 in full | The section 4 acceptance list passes |
| **M2 — Mafia** | 5.1 in all modes, both narrator modes, presets | A full 8-player game in tests + a real game with friends |
| **M3 — Al-Dakheel** | 5.2 + 40 locations + admin editor | A real 6-player game |
| **M4 — Quiz games** | 5.3 + 5.4 + starter packs + admin editor + CSV import | A Seen Jeem game with 3 teams; Fill the List in both modes |
| **M5 — Secret Hitler** | 5.5 | Rules tests pass for every player count |
| **M6 — Amman Deal** | 5.6 (after the owner confirms RULES.md) | A full 4-player game in tests + a real game |
| **M7 — Souq Thieves** | 5.7 | A real 8-player game |
| **M8 — Builder** | 5.8 | Mafia house roles rebuilt in the builder and playable |
| **M9 — Polish** | Sounds and music for every theme, animations, install-to-home-screen (PWA), a "how to play" screen per game (AR/EN) | The owner's checklist after testing |

### 6.1 Milestone −1: retire the old server and move the domain (do this first)

**Status (27 Nov 2026):** the Contabo VPS (vmi3694083, 167.86.109.16) that pingoapp.me pointed to is **suspended for an overdue payment**, and the panel blocks cancelling it. The owner has **asked Contabo support to cancel it** and waive the overdue invoice. The paused project on it is **not being backed up**. The owner chose to let it go, so **don't ask for SSH access or try to reach that server**. Claude Code's only job with Contabo: if the owner shares Contabo's reply, help them handle it (e.g. paying the final invoice if required). Never cancel or pay anything for the owner.

**Step 1 — Move pingoapp.me's DNS to Cloudflare (free).**
- The owner adds `pingoapp.me` to a free Cloudflare account. Cloudflare imports the existing DNS records; check them against the registrar's records, **especially email records (MX, SPF, DKIM)** if the owner uses email on this domain.
- The owner changes the nameservers at the registrar to the two Cloudflare gives. The domain stays registered where it is; only DNS moves.
- Wait until Cloudflare shows the domain as **Active**, then delete the old A record pointing to 167.86.109.16.

**Step 2 — Point the domain at Pingo** (after Milestone 0 is deployed):
- Attach `pingoapp.me` (and `www.pingoapp.me` → redirect to the root) to the Cloudflare Pages project, and set up the Worker route.

**Acceptance:** pingoapp.me is Active on Cloudflare, its old A record to 167.86.109.16 is removed, email (if any) still works, and after Milestone 0 the domain serves Pingo.

---

## 7. Testing at gatherings (checklist per milestone)

- Laptop on the TV via HDMI or cast, or the TV's browser at `pingoapp.me/host`.
- Test with at least one iPhone (Safari) and one Android phone (Chrome), on Wi-Fi **and** mobile data.
- Lock a phone mid-game, unlock → it's back in the same seat.
- Close the host tab and reopen → the room continues.
- A remote friend on another network joins and watches the TV view.
- Switch Arabic ↔ English mid-game.

---

## 8. Out of scope for V1 (but planned; see section 9)

Online mode with strangers, user accounts, payments, voice/video inside the app, native apps (the PWA covers home-screen install), AI-generated questions.

---

## 9. Long-term vision: decisions to build in now

### 9.1 Build these into V1 (cheap now, expensive later)

| Area | Decision now | Why |
|------|--------------|-----|
| **Player identity** | Every device gets a random, anonymous `playerId` (UUID in `localStorage`), separate from the typed name. All state, history and reconnects use `playerId`, never the name. | Accounts can later attach to an existing `playerId`, so history carries over. |
| **Room model** | Rooms have a `visibility` field (`private` now; `public` later), a `maxPlayers`, an `ownerId` and a `hostId` (these can differ). | Public rooms and room browsing become a flag, not a redesign. |
| **Permissions** | One server-side `can(actor, command, room)` check for host commands (kick, start, settings). | Online play needs moderation; everything goes through one place. |
| **Feature flags** | A `features` table/config (`onlineMode`, `accounts`, `builderBoardGames`…), all off in V1. | New modes ship behind flags and are tested privately first. |
| **Game registry** | Games register through a manifest (`id`, version, tags, player counts, `isOriginal`, `licence`, `publicAllowed`). | The library scales to many games, and the app knows which games may be offered publicly. |
| **Versioned definitions** | Game modules and custom-game JSON carry a `version`; saved presets/custom games are migrated when a version changes. | Games evolve without breaking saved content. |
| **Content ownership** | Every pack/custom game has `ownerId` and `visibility` (`private` / `shared` / `public`) columns, even if only the admin creates content in V1. | Later, players can create and share their own packs. |
| **Rate limiting and input limits** | Limit messages per connection, name length, text length; sanitise all player text. | Required before strangers can join. |
| **Analytics-light** | Record finished games in `saved_games` (game, player count, duration, winners). No personal data. | Shows which games people actually play when deciding what to build next. |
| **Scale-out shape** | One Durable Object per room (already the plan); no global state in a single object. | It scales to many rooms without redesign. |

D1 changes from section 4: add `owner_id` and `visibility` to `packs`, `presets` and `custom_games`; add a `version` to `custom_games`; store `playerId`s in `saved_games.players_json`; add a `features` table.

### 9.2 Later phases (not now; for future planning)

1. **More games:** keep adding modules; each new game should reuse primitives and add at most one new one. First idea on the list: **Pingo Bingo**, the platform's signature game.
2. **Our own board games:** digital versions of classic board-game styles (e.g. tile placement, trading, area control, word grids) built on the board primitives, with **original names, rules text and art**. A board-game template in the builder: board layout editor, card/deck editor, token types, turn structure, win condition.
3. **Online mode:**
   - Optional accounts (email magic link or Google) attached to the existing `playerId`; friends list; invite links.
   - Public rooms: a lobby listing open rooms by game and language, quick-match, a room password option.
   - Built-in voice is the hardest part. Start with "join our call" links, and consider WebRTC audio later.
   - Moderation: report/kick/ban, a profanity filter for names and chat (Arabic + English), and host transfer when the host leaves.
   - Text chat for remote play (needed for Mafia-style games without voice).
4. **Costs:** Cloudflare's free plan easily covers the friends-only version. A public version with many players may exceed the free daily limits (requests fail instead of being charged). At that point, decide whether to move to the paid Workers plan. Never switch plans automatically.

### 9.3 Legal note before going public

Playing private versions with friends is fine. **Before any public or online launch**, every game offered publicly must be original or properly licensed:
- **Secret Hitler** is licensed CC BY-NC-SA 4.0: OK in a free, non-commercial public version with credit and the same licence for derived material, but **not** in anything that earns money. Mark it `publicAllowed: noncommercial-only`.
- **Amman Deal** follows Monopoly Deal's rules. Game mechanics generally aren't protected, but names, card text and art are, so keep it fully re-themed (already the plan) and get advice before a public launch. Mark it `publicAllowed: review`.
- Mafia, Spyfall-style, quiz and list games, and Souq Thieves are generic mechanics or original designs: `publicAllowed: yes`, as long as the content (questions, art) is ours.
- Questions and lists must be written by us, not copied from other quiz apps or sites.

(This is a planning note, not legal advice. Check with a lawyer before a public or paid launch.)
