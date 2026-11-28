# Pingo · plan for Claude Code: host game picker, game covers and button system

Added to the remaining work on 28 Nov 2026. Design sources in `Pingo App Game Assets` (stored flat, no `host/` folder):
`covers/*.svg` (14 files), `covers-sheet.png`, `picker.png`. The plan's `host/picker.html` and `host/covers.zip` are not in the folder.

Scope: the host (TV) lobby's game picker. Three changes, one PR:
1. Game picker becomes a grid of game cards, each with a cover and the game name.
2. Choosing a game hides the others and shows only that game's settings, the start button, and a "Change game" button.
3. One button system for every button in the app, starting with the top bar, which currently mixes three styles.

Reference: `host/picker.html` (renders in `host/picker.png`). Covers: `host/covers/*.svg` (also in `host/covers.zip`), contact sheet `host/covers-sheet.png`. Use the prototype's markup and CSS values as the source; do not invent new ones.

---

## 1. Game data and covers

- Each game record in `packages/games/<game>` gets two fields: `cover` (the SVG path, e.g. `/covers/mafia.svg`) and `name` in both languages. The picker reads them from the same registry the engine uses, so the picker and the engine cannot disagree.
- Copy the 14 SVG files into `apps/web/public/covers/`, named by game id:

| Game id | File | Name (EN / AR) |
|---|---|---|
| mafia | mafia.svg | Mafia / المافيا |
| al-dakheel | al-dakheel.svg | Al-Dakheel / الدخيل |
| secret-cabinet | secret-cabinet.svg | Secret Cabinet / الحكومة السرية |
| fill-list | fill-list.svg | Fill the list / املأ القائمة |
| charades | charades.svg | Charades / تمثيل |
| who-am-i | who-am-i.svg | Who am I / من أنا؟ |
| drawing | drawing.svg | Drawing / الرسم |
| word-chain | word-chain.svg | Word chain / سلسلة الكلمات |
| five-right | five-right.svg | Five right / خمسة صح |
| letters | letters.svg | Letters / حروف |
| auction | auction.svg | Auction / المزاد |
| cipher | cipher.svg | Cipher / شفرة |
| answer-right | answer-right.svg | Answer Right / جاوب صح |
| board-quiz | board-quiz.svg | Board quiz / بورد كويز |

- Covers are SVG at 480×300 (8:5). In the grid they render at full card width with `aspect-ratio: 8 / 5`, `width: 100%`, `height: auto`, `border-radius: 12px`. Always set `alt` to the game name.
- Do not use the covers as raster images at a different ratio, and do not re-draw them. If art changes, replace the file with the same name.

## 2. Picker behaviour

**State A · choose a game (default)**
- Grid of game cards: 5 columns on the TV (1280 px and wider), 3 columns at 900–1279 px, 2 columns below 900 px (phone host view, if any).
- Each card is a `button` with `aria-pressed` set to the selected state. Card content: cover, English name (bold), Arabic name (muted). No other text.
- Cards are keyboard-focusable; focus shows the visible focus ring from the tokens (`--focus`).
- A game the room cannot run yet (not live, or its rules fail) is still shown, with a "Coming soon" tag, and cannot be chosen.

**State B · a game is chosen**
- Hide the grid completely (do not leave it collapsed or dimmed).
- Show, in order: a heading with the game name (EN + AR), a "Change game" button aligned to the end of the heading row, the game's settings rows, a validation line, and the "Start game" button.
- Settings rows use the segment and stepper controls from the prototype. Only the settings that belong to the game appear; the values come from that game's setup schema.
- "Change game" returns to State A and clears the chosen settings for that game only. Other games keep their saved settings.
- Start stays disabled until the validation line is empty. The validation line is the reason it is disabled, in the user's language (e.g. "Need at least 2 players (you have 0)").
- Changing the game selection moves focus to the new heading, so screen readers announce the change.

**Transition**
- Show the change instantly. No animated grid collapse, since the TV is viewed from 3 m and motion adds nothing there. Respect `prefers-reduced-motion` in any case.

## 3. Button system

Apply to every button in the app, not just the top bar.

| Variant | Use | Background | Text | Border | Notes |
|---|---|---|---|---|---|
| primary | the main action on a screen (Start game, Create room) | `--primary` (dark theme: `#F26A6F`) | `--onPrimary` | 2px `--primary` | one per screen |
| secondary | other actions (Sign out, Light, Change game, Join) | `--surface` (`#2A2A2A` in dark) | `--text` | 2px `--borderStrong` | the default |
| selected (segment/option) | the chosen value in a group | `--primary` | `--onPrimary` | 2px `--primary` | only inside a group |
| ghost | low-emphasis text action | transparent | `--text` | 2px `--borderStrong` | use sparingly |
| disabled | any button that cannot act | `#3A3A3A` (dark) | `#8C8273` | 2px `#4A4A4A` | no shadow, `cursor: not-allowed` |
| icon | single-glyph buttons | as secondary | `--text` | as secondary | square, 44 × 44 px |

Shared metrics for every variant:
- Height 44 px on phones and TV (minimum tap target 48 px on phones, so use 48 px on phones).
- Radius 14 px. Border 2 px. Padding `0 18px` (text buttons). Icon buttons are 44 × 44 px with no padding.
- Font: Baloo Bhaijaan 2, 800, 16 px (TV: 17 px).
- Gap between icon and text: 8 px.
- Focus ring: the token `--focus`, 3 px outside the border.

**Top bar fix (required)**
The top bar currently shows "Sign out" (small pill), "Light" (larger pill) and the Arabic toggle (a square). Make all three secondary buttons with the shared metrics above. The toggle is an icon-style button with the same 44 px height as the others.

**Other buttons to check**
- Every "Start game", "Create room", "Pick a game" uses the primary variant on its screen.
- Settings segments use the same height and radius as the buttons; the selected value uses the selected variant.
- Steppers (− and +) are icon buttons of the same size.

**Tokens**
- Every colour comes from `tokens.json`. The prototype's raw hex values are for reference; replace them with token names.
- Add the missing tokens if the prototype needs them: `onSurface`, `disabledBg`, `disabledText`. Add them to both light and dark sets.

## 4. Accessibility

- Every card and segment option is a real `button`; no `div` with a click handler.
- `aria-pressed` on selectable items; `aria-disabled` plus the reason text on disabled ones.
- Visible focus ring on every interactive element.
- Contrast: every text/background pair in the new states passes WCAG 2.2 AA (4.5:1 for text, 3:1 for the border of a control).
- The validation line is a live region (`aria-live="polite"`).
- TV text: game names at 17 px minimum; settings labels at 17 px minimum.

## 5. Bilingual

- All labels come from the string table: "Change game", "Start game", "Games", the validation messages, and the "Coming soon" tag.
- The layout respects `dir`. In Arabic, the heading row puts the "Change game" button at the start side (left in RTL). Use logical properties (`margin-inline-start`, `justify-content: space-between`).
- Arabic and English game names are both shown on every card and the State B heading.

## 6. Tests

| Layer | Test |
|---|---|
| Unit | Picker state machine: default → chosen → change → default; settings are per game; Start disabled until validation is empty |
| Component | Card renders cover, EN and AR names; `alt` set; `aria-pressed` toggles; disabled game cannot be chosen |
| Visual | Playwright screenshots of State A and State B at 1280 px, in dark and light, compared with `host/picker.png` |
| Button audit | Script finds every `button` and checks it uses one of the variants (no inline colours, height 44 or 48, radius 14) |
| Top bar | Sign out, theme toggle and language toggle have the same height, radius, border and padding |
| Accessibility | axe on the picker in both states; keyboard-only walk: tab through cards, choose one, change game, start |
| i18n | No missing string in either language; the Arabic layout places "Change game" on the start side |

## 7. Acceptance

- The default screen shows all games as cards with covers.
- Choosing a game shows only that game's settings, the start button and "Change game". The grid is not visible.
- "Change game" returns to the grid and keeps other games' settings.
- Every button in the app uses one of the variants above; the top bar buttons match.
- All tests pass; the owner has reviewed both states on the TV.

## 8. Owner decisions still needed

| Item | Blocks | Recommended default |
|---|---|---|
| The live app lists "Answer by number", "The Scale", "One hint", "Draw & guess" | Card grid contents | Remove them from the picker unless the owner adds them to the spec and the design. Keep the 14 games in the spec. |
| "Secret Hitler" in the live app | Card name | Rename to "Secret Cabinet" (trademark decision in DECISIONS.md) |
| "Judge: The screen" shown as a single option | Settings row | Keep the row, but hide it when the game has only one judge option |
| Covers are original vector art | Release look | Keep for the first release; owner may commission illustrated versions later |

## 9. Do not

- Do not keep the grid visible in State B, even dimmed.
- Do not show the settings of more than one game at once.
- Do not add a new button colour or size outside the table.
- Do not load covers from a CDN or re-draw them.
- Do not add the four non-spec games to the picker without the owner's decision.
