# Pingo — UX discovery and flows (whole product)

Written for: the product owner and the developers building Pingo.
Source: `pd-work/pingo/brief.md`, `PLAN.md`, `docs/PROGRESS.md`. Labels: **Known** = in PLAN/PROGRESS or the code. **Assumed** = to validate. No research has been done; there is no usage data in the repo.

---

## 1. Jobs to be done

Ranked by importance to the product. Frequency is **Assumed** (no data).

1. When the group has gathered and wants to play, I want everyone in one room fast, so we can start without anyone needing an account.
2. When I'm hosting, I want to pick a game, its mode and its settings in a few taps, so the group isn't waiting.
3. When I'm a player with my own phone, I want to join by scanning the code (or typing it) and give my name, so I get a seat.
4. When my phone drops or I close the tab, I want to rejoin my same seat, so I don't lose my place. (**Known**: reconnect with a stored token is built.)
5. When I hold a secret role, I want to see only my own role and actions on my phone, so the game stays fair. (**Known**: server builds per-viewer views.)
6. When I'm far away, I want to join by link and watch the TV view on my phone, so I can play with the group. (**Known**: PLAN §4.)
7. When the game ends, I want to see the result and standings, so we can decide the next game. (**Known**: podium and ranked list built.)
8. When I host again, I want to reopen a saved game or preset, so I don't set it up again. (**Known**: saved games and presets exist.)

**Driving job:** 1 (the join path). It is the success metric's path: players join in one try.

---

## 2. Personas

Three at most. Every claim is marked.

### P1 — The host
- **Device and place:** TV or laptop in the room. The host may also use a phone next to it. (**Known**: host screen is `/host` on TV or laptop.)
- **Context:** Often the person who arranged the gathering. Sets up before people arrive. (**Assumed**.)
- **Goals:** Get everyone seated; pick a game; start. (**Assumed**.)
- **Frustrations:** Players who can't get in; slow setup; not knowing who is still connected. (**Assumed**, PLAN §4 handles "greyed out" for dropped players: **Known**.)
- **Quote (illustrative, not research):** "Everyone's here — I just want the code on the TV and to start."

### P2 — The player on a phone
- **Device:** Cheap Android or iPhone with Safari or Chrome. (**Known**: PLAN §2.)
- **Context:** Dim room, one hand, may arrive late, may be on mobile data. (**Known** for dim room and cheap phones from PLAN; late arrival and data are **Assumed**.)
- **Goals:** Scan, type a name, get a seat, see their role or cards privately. (**Assumed**.)
- **Frustrations:** Code doesn't work; name rejected; a secret visible to others; losing place. (**Assumed**.)

### P3 — The remote friend or spectator
- **Device:** Phone, not in the room. (**Known**: PLAN §4.)
- **Goals:** Join by the link; watch the TV view. (**Known**: `spectatorView`.)
- **Frustrations:** Unclear whether they're seated or just watching; connection drops. (**Assumed**.)

---

## 3. Journey: one gathering

| Stage | Arrive | Create room | Gather players | Pick game and set up | Play | See result | Next |
|---|---|---|---|---|---|---|---|
| **Doing** | Open Pingo on TV | Create room | Show code and QR on TV; people join on phones | Choose game, mode, settings, teams, narrator | Play with phones or TV | Read podium | Play again, reopen saved game, or leave |
| **Thinking** (Assumed) | "Will this start quickly?" | "Is the code clear from the couch?" | "Did mine get in?" | "What do I pick?" | "Can I see my role?" | "Who won?" | "Same group, next game?" |
| **Feeling** (Assumed) | Curious | Relieved | Impatient if stuck | Engaged | Absorbed; anxious about secrets | Happy or teasing | Keen |
| **Touchpoints** | `/host` | Room screen (code, QR, URL) | `/join/:code`, `/` | Game library, setup forms | TV game screen, phone private view | TV podium, phone ranked list | Saved games |
| **Pain points** (Known or Assumed) | Sign-in is optional, but the top bar shows it (Known) | Code misread (Known: no O/0, I/1) | Room not found; expired; name taken (Known); QR scan fails in dim light (Assumed) | Too many options (Assumed) | Phone drops mid-game (Known: reconnect) | Unclear standings (Assumed) | Re-setup (Known: presets) |
| **Opportunity** | Land straight on the lobby | Large code and QR | Join in one tap after scanning | Presets first, then the library | Private view that never leaks | Clear next action | One-tap rematch |

**Moment of first value:** the first time a player's name appears on the TV seat list. Make this the fastest thing in the product.

---

## 4. Information architecture

### Objects (nouns)
Room · Seat (player) · Spectator · Game (library item) · Mode · Settings · Preset · Team · Narrator · Phase · Result · Saved game · Account (optional) · Question pack · Admin.

### Actions (verbs)
Create room · Show code · Join (scan, type, link) · Name yourself · Pick avatar · Kick · Reorder seats · Choose game · Choose mode · Change settings · Split teams · Choose narrator · Start · Play (act, vote, reveal, hand over) · Pause or skip timer · Correct score (host) · End game · Save preset · Reopen saved game · Remove from history · Switch language · Open TV view · Sign in.

### Navigation models

**Host (TV or laptop, `/host`):** no bottom nav. A linear state machine with one persistent bar holding the room code and language toggle.
`Create room → Lobby (code, QR, seats, game library) → Game setup (mode → settings → teams → narrator) → Start → Game (TV) → Result → back to Lobby`.

**Player (phone, `/join/:code`, `/play`):** no bottom nav during play. Three states, plus tabs only in phones-only mode.
`Join (name, avatar) → Waiting in lobby → Game → Result`.
In phones-only mode: **Table** (public) and **Me** (private) tabs. Remote friends and spectators get a **TV view** tab.

**Home (`/`):** type a room code, or go to create. Sign-in is available (**Known**: accounts and sign-in built; no accounts required to play).

**Admin (`/admin`):** PIN gate. Not in any player path.

---

## 5. Flows, with every branch

Screen IDs below are used in §6. Diamonds are decisions; red edges are error paths.

### Flow A — Host creates a room and gathers players (critical path)

```mermaid
flowchart TD
  A([HOME-01 Home]) --> B{Create or join?}
  B -->|Create| C([HOST-01 Room created: code, QR, URL])
  B -->|Has code| J([JOIN-01 Join])
  C --> D([HOST-02 Lobby: seats fill as people join])
  D --> E{Enough players for a game?}
  E -->|No| D
  E -->|Yes| F([HOST-03 Game library])
  F --> G{Game needs a screen?}
  G -->|No| H([HOST-04 Choose mode])
  G -->|Yes| I([HOST-05 Settings from schema])
  H --> I
  I --> K{Team game?}
  K -->|Yes| L([HOST-06 Teams: random, manual, captains])
  K -->|No| M{Hidden roles?}
  L --> M
  M -->|Yes| N([HOST-07 Narrator: app or human])
  M -->|No| O{Start check}
  N --> O
  O -->|Too few or bad config| P([HOST-08 Fix before start]) --> I
  O -->|OK| Q([TV-01 Game starts])
  D -. room idle 12 h .-> R([HOME-02 Room expired]):::err
  classDef err stroke:#c62828,stroke-width:2px;
```

**Branches and states**
- **Room created but phone not yet joined:** lobby shows "waiting for players" with code and QR still large. (Assumed copy.)
- **Start blocked:** fewer than `minPlayers` (**Known** in the module contract). Show who is missing and the minimum. Never a silent disabled button.
- **Mode hidden:** unsupported modes for the game are hidden, not greyed (**Known**, PLAN §4).
- **Preset:** if one exists, offer it first; "Start with last settings" is the default. (**Assumed** default; presets **Known**.)
- **Room expired after 12 h idle:** host sees "This room has closed" with a button to create a new one. (**Known** expiry; copy **Assumed**.)
- **Server error on start:** keep setup values, show a retry. (Assumed.)

### Flow B — Player joins (QR, code, or link)

```mermaid
flowchart TD
  A([Player opens camera or link]) --> B{How did they arrive?}
  B -->|QR scan| C([JOIN-01 Name and avatar])
  B -->|Typed code at /| C
  B -->|Link /join/:code| C
  B -->|Camera denied| T([JOIN-03 Type the code instead]) --> C
  C --> D{Room found?}
  D -->|No| E([JOIN-02 Room not found: check the code]):::err --> C
  D -->|Closed or expired| F([JOIN-04 Room has closed]):::err
  D -->|Yes| G{Name valid 2–16?}
  G -->|No| H([JOIN-01 inline error]):::err --> C
  G -->|Yes| I{Name taken?}
  I -->|Yes| J([Name gets a number appended]) --> K
  I -->|No| K{Game in progress?}
  K -->|No| L([JOIN-05 Waiting in lobby: seated])
  K -->|Yes| M{Spot available?}
  M -->|Yes, late join| N([Late seat or spectator: OPEN QUESTION])
  M -->|No| O([SPEC-01 Watch as spectator])
  L --> P{Connection drops?}
  P -->|Yes| Q([Reconnecting banner; same seat via stored token])
  Q -->|Back| L
  Q -->|Kicked| R([JOIN-06 You were removed by the host]):::err
  classDef err stroke:#c62828,stroke-width:2px;
```

**Branches and states**
- **Room not found:** exact copy in both languages; keep the typed code visible so it can be corrected (**Known** screen exists; detailed copy **Assumed**).
- **Name rules:** 2–16 characters, Arabic or Latin, emoji allowed (**Known**). Empty, too short and too long each get an inline message.
- **Duplicate name:** number appended automatically (**Known**). Show the final name so it isn't a surprise.
- **Camera permission denied or unsupported:** fall back to typing the code; never a dead end. (**Assumed**: the scanner is part of the join path; permission copy is needed.)
- **Reconnect:** same seat, using the token kept on the device (**Known**). If the token is gone (new browser), join as a new player; the old seat stays greyed until the host removes it. (**Assumed** handling.)
- **Kicked:** a clear message and an exit to the home screen. (**Known** kick; copy **Assumed**.)
- **Offline on join:** "No connection" with retry, not a generic error. (**Assumed**.)

### Flow C — Player in a game (phone)

```mermaid
flowchart TD
  A([Game starts on TV]) --> B{Mode?}
  B -->|Screen + phones| C([PLY-01 Private view: my role or hand])
  B -->|Phones only| D([PLY-01b Tabs: Table and Me])
  B -->|Pass and play| E([PLY-02 Pass to my name; tap when only I look])
  E --> C
  C --> F{Night or secret action?}
  F -->|Has action| G([PLY-01 Act])
  F -->|No action| H([PLY-03 Same night screen: tap dummy "I'm asleep"])
  G --> I{Server accepts?}
  I -->|Rejected| J([Toast: "Not now" with reason]):::err --> C
  I -->|Accepted| K([Waiting for others: no hints about who acted])
  H --> K
  K --> L{Timer?}
  L -->|Ends| M([Auto-advance; my missing action counts as none])
  C --> N{Connection drops?}
  N -->|Yes| O([Reconnecting; state restored on return])
  classDef err stroke:#c62828,stroke-width:2px;
```

**Branches and states**
- **Action rejected by server:** show why in plain words; never hide the state. The server is the referee (**Known** rule).
- **Night screens:** every phone shows the same screen and the same tap count so no one can see who is acting (**Known**, PLAN §4).
- **Timer runs out:** clear feedback that time is up and what happens next (**Assumed**).
- **Pass and play:** hand-off screen before any private info; "Tap to hide and pass to Next" after (**Known**).
- **Private info safety:** role and hand never appear on the TV or another phone (**Known** rule; tests required).
- **Late or hidden state:** if a view can't be built for a player, show "Waiting for the host" not an empty screen (**Assumed**).

### Flow D — Remote friend or spectator

```mermaid
flowchart TD
  A([Friend opens the link]) --> B([JOIN-01 Name])
  B --> C{Seat free?}
  C -->|Yes| D([Seated, flagged "remote"])
  C -->|No or late| E([SPEC-01 Spectator])
  D --> F([PLY-04 TV view tab available])
  E --> F
  F --> G{Connection poor?}
  G -->|Yes| H([TV view shows last known state with a "reconnecting" note])
```

**Branches and states**
- **Seated vs spectator:** the phone must say which one they are. (**Assumed** copy.)
- **Poor connection:** show the last known state and say so; don't blank the screen. (**Assumed**.)

### Flow E — Results and next game

```mermaid
flowchart TD
  A([Game ends]) --> B([TV-02 Podium])
  B --> C([PLY-05 Phone: ranked list])
  B --> D{Host correction?}
  D -->|Yes| E([Score ±1 adjust]) --> B
  B --> F{What next?}
  F -->|Same group, new game| G([HOST-03 Game library])
  F -->|Save this game| H([HIST-01 Saved game keeps standings])
  F -->|Rematch| I([Same players and settings: one tap])
  H --> J{Remove from history?}
  J -->|Yes| K([Confirm step, then remove one by one]) --> H
```

**Branches and states**
- **Ties:** show the tie, not a winner chosen silently (**Assumed**; ranking rules per game).
- **Saved game reopened:** standings are kept (**Known**).
- **Remove from history:** confirmation first (**Known**).

### Flow F — Sign-in and admin (secondary)
- **Player sign-in:** optional; players never need an account to play (**Known** rule). Signed-in user shows in the top bar (**Known**).
- **Admin PIN:** wrong PIN shows attempts left; after 5 wrong attempts, lock out for 10 minutes (**Known**, PLAN §4). Players never see the PIN screen.

---

## 6. Screen list

| ID | Name | Purpose | Primary action | States needed | Platform |
|---|---|---|---|---|---|
| HOME-01 | Home | Start or join | Create room / enter code | empty, error (bad code), offline | Phone and TV |
| HOME-02 | Room closed | Explain expiry | Create new room | expired | TV and phone |
| HOST-01 | Room created | Show code, QR, URL | (none) — continue to lobby | loading | TV |
| HOST-02 | Lobby | Seats fill; choose game | Choose game | 0 players, partial, full, dropped player greyed | TV |
| HOST-03 | Game library | Pick a game | Open game | empty filter, long Arabic names | TV |
| HOST-04 | Mode | Shared screen, phones only, pass and play | Choose mode | unsupported modes hidden | TV |
| HOST-05 | Settings | Form from `configSchema` | Continue | invalid value, long label | TV |
| HOST-06 | Teams | Random, manual, captains | Split | uneven numbers, empty team | TV |
| HOST-07 | Narrator | App or human narrator | Choose | none | TV |
| HOST-08 | Fix before start | Say what's missing | Fix | too few players, bad config | TV |
| TV-01 | Game (TV) | Public state | (game-specific) | per game phase, waiting, timer ended | TV |
| TV-02 | Podium | Result | Next game / save | tie, no result | TV |
| JOIN-01 | Name and avatar | Get a seat | Join | empty, too short, too long, taken | Phone |
| JOIN-02 | Room not found | Recover from a bad code | Retype code | not found | Phone |
| JOIN-03 | Type the code | Camera fallback | Join | invalid code | Phone |
| JOIN-04 | Room closed | Explain expiry | Back home | expired | Phone |
| JOIN-05 | Waiting in lobby | Confirm seat | (wait) | seated, reconnecting | Phone |
| JOIN-06 | Removed | Explain kick | Back home | kicked | Phone |
| PLY-01 | Private view | Role, hand, action | Act | per game, rejected action, waiting | Phone |
| PLY-01b | Phones-only tabs | Table and Me | Switch tab | one tab empty | Phone |
| PLY-02 | Pass to name | Hand-off before private info | Tap when alone | none | Phone |
| PLY-03 | Night screen | Same screen for all | Tap | asleep / acting | Phone |
| PLY-04 | TV view | Public view on phone | (watch) | last known, reconnecting | Phone |
| PLY-05 | Ranked list | Result on phone | Done | tie | Phone |
| SPEC-01 | Spectator | Watch without a seat | Watch | late join, poor connection | Phone |
| HIST-01 | Saved games | Reopen, remove | Reopen | empty, confirm remove | TV and phone |
| AUTH-01 | Sign in | Optional account | Sign in | error, offline | Phone and TV |
| ADM-01 | Admin PIN | Owner-only gate | Enter PIN | wrong, locked out | Laptop |

Every screen ships with empty, loading, error, offline and permission states, and with Arabic and English long-string variants (playbook rule). The table lists the states that matter most; the rest follow the same pattern.

---

## 7. Success and validation

### Metric
- **Join in one try:** share of invited people seated without a retry or help. Denominator: people who opened the join link or scanned the QR (**Assumed** definition).
- **Target:** [Research needed: baseline. No data in the repo.]

### Events to instrument (names are proposals)
`room_created` · `join_started` (method: qr | code | link) · `join_failed` (reason: not_found | closed | name_invalid | offline | camera_denied) · `join_seated` (time since first open) · `seat_reclaimed` (reconnect) · `game_selected` · `game_started` (mode, team, narrator) · `game_finished` · `saved_game_reopened`.

### Usability tasks (scenarios, not instructions)
1. "Your friends are here. Get everyone into the room and start a game on the TV."
2. "You scanned the code but the page says the room isn't found. Get into the room."
3. "Your phone went dark mid-game. Get back to your seat."
4. "You're abroad and want to follow the game. Join so you can watch."

### Riskiest assumption and cheapest test
**Riskiest:** players can scan and seat themselves on cheap phones in a dim room without help.
**Cheapest test:** at the next gathering, five people with their own phones scan once each; note time to seated and each failure. No analytics needed for this.

---

## 8. Open questions for the owner

1. **Late join mid-game:** can a player take an empty seat, or only spectate? (Changes Flow B and JOIN-05.)
2. **Maximum players per room:** is there a cap? (Not in PLAN.)
3. **Camera permission copy:** wording for the QR fallback in both languages.
4. **Numerals:** Western or Arabic-Indic in the app? (Not decided in PLAN.)
5. **Metric baseline:** how do we get any usage data on the free tier without adding a paid service?
