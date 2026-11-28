Written for: a designer or design AI (Claude) who will design the screens for Pingo. Language: product terms in English; every screen text is Arabic first with an English version.

# Pingo (بينجو) — app specification for screen design

Last updated: 28 Nov 2026

## 1. What it is
Pingo is a bilingual party-games platform for private gatherings (family, friends, offices). One person opens the game on a shared screen (TV, laptop or tablet). Everyone else joins from their own phone with a short room code or QR code. The shared screen shows what everyone may see. Phones show private information and actions (your role, your hand, your vote, your word).

Languages: Arabic is the default and is right-to-left (RTL). English is available from a language toggle. Every layout must work in both directions.

## 2. Roles
- **Host screen (TV / laptop):** opened at a room address with the code. Shows the public state, the QR code and the code while the lobby is open. Any screen opened at the host address can run the game. Phones cannot run it.
- **Player (phone):** joins with the code, must be logged in, keeps their seat on reconnect. Sees only their own private data.
- **Guest:** cannot join a room without logging in. There is no anonymous play.
- **Narrator (for Mafia, human narrator mode):** a player whose phone shows the narrator tools.

## 3. Accounts and login
- Sign-in with **username + password**, or **Google sign-in**.
- Register: username, password, display name. Errors: username taken, bad username, weak password, server error.
- A logged-in user's session lasts 30 days on that device.
- Logging in is required to join any room. A signed-out phone sees the login screen first.
- Finished games are saved to the player's history. Questions seen in a finished game are recorded per player (see section 6).
- Not built yet: account settings screen, password reset, account deletion (the mobile release plan requires a delete-my-data option).

## 4. Core flow
1. Host opens the app, taps create room. The TV shows a large code, a QR code and the list of joined players.
2. Each phone logs in, scans the QR or types the code, and enters the lobby.
3. Host can kick a player, move seats and pick the host role on a phone.
4. Host chooses a game and its settings in a setup form, then starts it.
5. The TV shows the public board; each phone shows its private view.
6. The game ends with a result screen (TV) and a result card per player (phone).
7. Rooms expire after 12 hours idle.

## 5. Games
Each game has: a setup form (host), a TV view, and a phone view. Names are Arabic first.

### 5.1 جاوب صح (Answer Right, quick-fire, id seenJeem)
- Quick-fire buzz round: first to buzz answers; the host judges. A wrong answer opens the question to others (steal).
- Board round: 6 categories × 5 rows, values 100 to 500, with double-value cells.
- Final round: each team wagers in secret on their phone, then answers out loud; the host marks the result.
- No answer options are shown anywhere in this game.
- Setup: pick categories, number of questions, teams.
- Phone: buzz button (large), your wager input, your private answer field.
- TV: board grid, current question, score bar, timer.

### 5.2 Board quiz (id boardQuiz)
- A 6-category board. Rows are 200, 200, 400, 400, 600, 600 points. Each row maps to a difficulty level.
- Turns alternate per cell. The turn team (or host) picks a category and row on their phone.
- No buzzing. The host shows the question on the TV and awards points to a team or to nobody.
- Needs exactly 6 categories and 2 players to start.
- Phone: the picker sees the board and taps a cell.
- TV: board with used cells greyed out, the question, the award buttons.

### 5.3 المافيا (Mafia, id mafia; also an app-narrator mode, id mafiaApp)
- Roles, Arabic names: ولد المافيا, شيخ المافيا, البنت, ولد المواطنين, plus Sheikh, Queen, Sniper, Mafia Jack, Citizen Jack and the citizens.
- Night: roles act in order (Mafia kill, Sheikh check, Queen block, Sniper shot).
- Day: nominations, a second nomination, defence, secret vote; a majority means more than half of living voters.
- Ties in the Mafia kill are broken at random (a revote would expose the Mafia phones).
- Two narrator modes:
  - **App narrator:** the app runs night and day and speaks the narration. The host sees the house rules form first.
  - **Human narrator:** the roles are dealt on phones; the narrator phone tracks deaths and night/day.
- Minimum 4 players.
- Phone: role card (hidden until tapped), night action, vote.
- TV: day/night indicator, alive players list, nominations, count-down.

### 5.4 الدخيل (Al-Dakheel, id dakheel)
- Word variant of a spy game. Host picks a category (places, food, people, things; 50 Jordanian items each, no religious items) and the number of spies.
- Everyone except the spy sees the word. The spy sees only "you are the spy".
- Phone: word card (hidden until tapped).
- TV: player list, timer, vote.

### 5.5 Secret Hitler (id secretHitler)
- Classic names only: Liberals and Fascists. No rename.
- Policy draw, president and chancellor nomination, election, policy enactment, special powers, veto.
- Phone: the hidden vote, the policy cards the president or chancellor can see.
- TV: board tracks, election tracker, policies enacted.

### 5.6 Fill the list (id fillList)
- Players write items for a list category in a time limit. Duplicates cancel out.
- Phone: text field and submit.
- TV: the category, timer, the list when revealed.

### 5.7 Charades (id charades)
- Acting game, 60 words. A player acts the word on the TV; others guess.
- Phone: the word card (for the actor only).
- TV: timer, guess log.

### 5.8 Who am I (id whoAmI)
- A card on the forehead game. Each player's card is hidden from them and visible to others.
- Phone: the card you hold is hidden from you; you ask yes/no questions.
- TV: round, turn order.

### 5.9 Drawing (id drawing)
- Drawing and guessing. The drawer gets a word on the phone; the TV shows the drawing.
- Phone: canvas for the drawer; a guess input for others.
- TV: drawing canvas (large), guesses.

### 5.10 Word chain (id wordChain)
- Players say a word starting with the last letter of the previous word. Each player has lives; a timeout costs one life.
- Phone: text input with a timer.
- TV: current word, lives per player, turn order.

### 5.11 Five right (id fiveRight)
- Five correct answers race. Prompts come from a built-in bank.
- Phone: answer field.
- TV: prompt, progress for each player.

### 5.12 Letters (id letters)
- An Arabic word-tile game (Scrabble-style, named "حروف"). Tiles have Arabic letters with counts and point values. Placements must form one line; every word formed must be in the dictionary. A 7-tile play gets a bonus (BINGO 10).
- Actions: play or pass.
- Phone: tile rack, place tiles, submit, pass.
- TV: board 15×15 (planned), scores, last play.
- The dictionary is merged from three open-licence sources (GPL-2.0 and MIT). Its licence notice is in the code folder.

### 5.13 Planned originals (not built)
- ارسم وخمّن (drawing) and Codenames, Wavelength, Just One, Telestrations and Jackbox-style games, built as original games with their own names and mechanics. Trademarked names must not be used.
- Auction (المزايدة): planned.

## 6. Question bank and no-repeat rule
- Answer Right and Board quiz: a logged-in player's seen questions are excluded from the next game. If a pool runs out, the exclusion is dropped for that cell only so the game can still be filled.
- Word games (charades, drawing, who am I): unseen words or cards come first. When a player has seen the whole list, it starts a new random cycle.
- Five right prompts, fill-the-list categories, Al-Dakheel locations: no-repeat per player.
- "Seen" is the union of items seen by all logged-in players in the room (stricter than tracking each phone alone). Finished games save what they used to each logged-in player's history.
- Live since 28 Nov 2026 (server deployed).
- Word chain, Letters, Mafia and Secret Hitler have no question bank.
- Question types in the bank: multiple choice, open answer, letter-pattern clue, order, dotless Arabic, charades, clues, image (flags, maps, badges).
- Image categories: flags and map outlines. Photo-based categories are removed.

## 7. Language and design rules
- Arabic default, RTL. English toggle. Every UI string is translated into both languages.
- Phone: tap targets at least 48px, readable in a dim room, works on cheap Android and iPhone Safari and Chrome.
- TV: readable from 3 metres. Large type, high contrast. Dark theme (background about #0f1115, accent amber #ffb020).
- Do not use brand logos. Use original badges.
- Show who is on turn clearly on both TV and phone.
- Empty, loading, error and disconnected states on every screen. A reconnecting banner on phones.

## 8. Screens to design (list)
1. Splash / language choice.
2. Login: username + password, Google sign-in, register.
3. Home (logged in): create room, join with code, my saved games.
4. Host lobby (TV): code, QR, player list, kick, seats, host picker, game picker.
5. Phone lobby: joined state, waiting, join with code.
6. Setup forms: one per game (section 5).
7. Game TV views: one per game.
8. Game phone views: one per game (including mafia narrator tools).
9. Result screens: TV and phone.
10. Saved games history (per account).
11. Reconnecting / room expired / kicked / error screens.

## 9. Data (for context)
- Accounts: users, sessions (hashed tokens), saved games, seen questions per user.
- Rooms: a Cloudflare Durable Object per room with the lobby and game state. Hidden information is sent only to the player allowed to see it.
- Server is the referee: the client only sends intents.
- Free tier only: Cloudflare Workers, Pages, Durable Objects, D1.

## 10. Open items
- Google sign-in needs the owner's OAuth client ID and secret.
- Login rate limiting not yet built.
- Admin PIN, pass-and-play mode, saved setups, remote-friends TV view: not built.
- Owner must play-test the Letters dictionary on phones.
- Board quiz capitals: the country data has no capital field; capital questions need another source.
