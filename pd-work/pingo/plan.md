# Pingo design fixes: full plan

Scope: apply the owner-approved token values (v1.0.0) and fix the findings from the design-system review.
Source of truth: `design-tokens.json` (root) → `scripts/gen-tokens.mjs` → `apps/web/src/styles/tokens.css`. Checked by `scripts/check-design.mjs` in CI.
Approved values: `pd-work/pingo/tokens.json`. Component notes: `pd-work/pingo/components.md`.

## 0. Ground rules
- Branch off `main` (`design/tokens-v1`). The current branch is `assurance/20261201-0145`, so do not work on it.
- One fix per commit (CLAUDE.md). Each commit leaves `pnpm test` and `check-design` green.
- Visual changes need owner sign-off before merge: team colours, button edges and avatar ink change how the games look.
- No new paid services (CLAUDE.md).

## 1. Findings to fix (from the review)

| # | Finding | Where in code | Fix | Approved? |
|---|---|---|---|---|
| F1 | Gold text on white: 2.25:1 | `.hint`, `.role`, `.rules-chev`, `.sj-value`, `.sj-cell` (index.css) | Text uses `--color-accent-text`; gold stays for fills | yes |
| F2 | Avatar initials use dark ink on every team colour; 4 light team colours fail (3.0–4.2:1) | `.avatar` (index.css:56) and the team colour arrays in `App.tsx`, `seen-jeem.tsx`, `board-quiz.tsx`, `scale.tsx`, `five-right.tsx` | Per-team ink `--color-on-team-N`; one shared team-colour module | yes |
| F3 | Team 1, 8, 10 fail as UI or ink on white in light mode | `TEAM` array in `gen-tokens.mjs` | Light steps #9A6A12, #A16207, #0369A1 | yes |
| F4 | Default buttons white on white in light mode (no visible edge) | `button` (index.css:28), surface-2 = white | 2 px `--color-border-strong` edge on the default variant | yes (look to confirm) |
| F5 | Reveal card dashed border invisible in light mode | `.reveal` (index.css:98) | border colour `--color-outline` | yes |
| F6 | Danger button 44 px (rule is 48) | `button.danger` (index.css:34) | min-height 48 | yes |
| F7 | Arabic leading below 1.5 (body) and no Arabic overrides | no `:lang(ar)` rules | `:lang(ar)` line-heights and no letter-spacing | yes |
| F8 | Text under 14 px (caption minimum) | `.tag` 13 px and others (inventory needed) | raise to 14 px; inventory every font-size under 14 | yes |
| F9 | Missing semantic roles (warning, info, secondary, containers, outline) | not in code | add tokens; no screen needs them yet | yes |
| F10 | Card padding 20 px (on the 4-pt grid, but no token) and button padding 22 px (off the grid) | `.card`, `button` | 24 px | yes: both use `--space-5` (decided 26 Dec 2026) |
| F11 | Dark hard shadow invisible on dark surfaces | `--shadow-hard` | dark-mode edge token | yes: `#4A4A4A`, the dark border grey (decided 25 Dec 2026) |

## 2. Phase A: token source (one commit)
1. Add the approved values to `design-tokens.json`, keeping its current camelCase keys so nothing breaks:
   - `accentText` (light `#8C5806`, dark `#E7B65A`).
   - `onTeam` array (10 values, per the table in `tokens.json`): light ink white for 1, 4, 5, 8, 9, 10; dark ink for 2, 3, 6, 7; dark mode always `#1C1C1C`.
   - `warning`, `onWarning`, `info`, `onInfo`, `secondary`, `onSecondary`, `primaryContainer`, `onPrimaryContainer`, `surfaceContainer`, `surfaceContainerHigh`, `outline`, `outlineVariant`, `errorContainer`, `onErrorContainer`.
2. Move the team colours out of `gen-tokens.mjs` into `design-tokens.json` (`team` and `teamDark` arrays with the approved light steps for 1, 8 and 10). `gen-tokens.mjs` then reads them. This is the only place team colours are defined.
3. Extend `gen-tokens.mjs` to emit the new `--color-*` variables for both themes.
4. Add Arabic type variables: `--line-ar-body` 1.5, `--line-ar-heading` 1.25, `--tracking-ar` 0.
5. Run `node scripts/gen-tokens.mjs` and commit the regenerated `tokens.css`.

Acceptance: `node scripts/check-design.mjs` passes. `tokens.css` diff shows only the intended variables.

## 3. Phase B: shared team module (one commit)
- New file `apps/web/src/lib/team-colours.ts` exporting `TEAM_COLOURS` (the `var(--color-team-N)` strings) and `TEAM_INK` (the matching `var(--color-on-team-N)` strings).
- Replace the five duplicated `COLOURS` / `TEAM_COLOURS` arrays with imports. The arrays are slightly different lengths today (2, 6, 6, 10); keep each game's slice, e.g. `TEAM_COLOURS.slice(0, 6)`.
- Avatars and seat chips take their ink from `TEAM_INK[i]`. Pass it as a CSS variable (`style={{ "--ink": TEAM_INK[i] }}`) and set `.avatar { color: var(--ink) }`.
- Unit test: every `TEAM_INK[i]` pairs with `TEAM_COLOURS[i]` at 4.5:1 in both modes. It reads `design-tokens.json`, so a later edit that breaks contrast fails the build.

Acceptance: `pnpm test` passes, including the new contrast test.

## 4. Phase C: accent text and surfaces (one commit per item)
- **C1 (F1):** change `.hint`, `.role`, `.rules-chev`, `.sj-value`, `.sj-cell` to `--color-accent-text`. Keep gold for fills (`.sj-letter`, `.sj-option.picked` border, drawing "gold" pen). Inventory the 54 `var(--accent)` / `var(--color-accent)` uses first and list each as text or fill in the commit message.
- **C2 (F4):** default button gets `border: 2px solid var(--color-border-strong)`. Check that ghost and primary still look distinct.
- **C3 (F5):** `.reveal` dashed border → `var(--color-outline)`.
- **C4 (F6):** `button.danger` min-height 48 px. Check the layout where it sits in a row.
- **C5 (F10):** `.card` padding 24 px; `button` padding-x 24 px. Both use `var(--space-5)`.

Acceptance per commit: screenshots before and after for the screens that use the element (see section 6).

## 5. Phase D: type (one commit)
- **D1 (F7):** add `:lang(ar)` rules: body and paragraph line-height 1.5; headings 1.25; `letter-spacing: 0`. Check the `.brand` and `.tv-code` rules, which keep their Latin tracking (the code stays `direction: ltr`).
- **D2 (F8):** inventory every `font-size` under 14 px in `index.css` and the `.tsx` inline styles. Raise them to 14 px; the TV and phone body minimums stay as they are.

Acceptance: `break-ui` pass on Arabic names with long words (see section 6).

## 6. Verification (before any deploy)
1. **Unit:** `pnpm test` (engine, games, shared, web). New tests: team ink contrast; `tokens.css` current.
2. **Design gate:** `node scripts/check-design.mjs` in CI.
3. **Contrast matrix:** `python3 scripts/contrast.py matrix pd-work/pingo/tokens.json` must stay 42/42 after any token change.
4. **Screenshots:** `snap.py` on these screens, in light, dark, LTR and RTL, at 390 px and 1440 px: join/lobby (phone and TV), Answer Right, Board quiz, Mafia role card, Letters, Five right, Charades. Save the before and after pairs under `pd-work/pingo/review/`.
5. **Worst case:** `break-ui` on the avatar and seat list with 16-character names, Arabic names with diacritics, and 10 teams.
6. **Browser tests:** Playwright (`pnpm test:browser`, local only) for the sign-in and lobby flow, plus one game happy path: host and 3 phones.
7. **Owner review:** the before and after screenshots for F2, F3 and F4 go to the owner. These change the look of every game.

## 7. Release
- Open one PR per phase, or one PR with a commit per fix. Describe the screenshot pairs in the PR body.
- Deploy: manual only. A merge does not deploy. After merge the owner runs Actions → deploy → Run workflow. No server change is needed.
- Update `docs/PROGRESS.md` at the end of the session.
- Rollback: revert the PR commit. `tokens.css` is generated, so reverting `design-tokens.json` and regenerating restores the old values.

## 8. Artifact and pd-work sync
- After Phase A is merged, re-export: `tokens.py … --css/--tailwind/--shadcn/--board` in `pd-work/pingo/tokens/`.
- Republish the design system artifact (https://claude.ai/artifact/GWLcnUaP9MxgREFemYNPTy) from the approved `tokens.json`. Read the index first: a concurrent save was replaced earlier, so re-read before every publish.

## 9. Decisions the owner must make
1. **F11, dark hard shadow:** decided 25 Dec 2026. Dark mode gets its own edge, `0 4px 0 #4A4A4A` (`shadow.hardDark`), the dark theme's border grey. It reads 1.92:1 on the dark page and 1.62:1 on a dark card: visible, but quieter than the labels. Black (1.23:1) still vanished, and border-strong (6.32:1) glowed.
2. **F3, team colours:** approved; merged in #247 and live since 25 Dec 2026.
3. **F4, default button border:** approved (the 2 px edge); merged in #247 and live since 25 Dec 2026.
4. **Flutter and Figma exports:** dropped (25 Dec 2026). The React app does not use them.
5. **F10, card and button padding:** decided 26 Dec 2026: 24 px (`--space-5`) for both. 16 px looked cramped on phones, and a width-based value would have used 16 on the smallest phones. Cards lose 8 px of text width at 320 px. At 24 px, the seat sheet's Kick button wrapped to two lines for a 20-character name at 320 and 360 px, so the sheet keeps 16 px (`--space-4`). With that, no seat-sheet label wraps more than before in English or Arabic at 320 or 360 px, and "Swap seat with Wiśniewska-Kowalczyk" at 320 px drops from three lines to two.

## 10. Order and effort (rough)
| Phase | What | Blocks |
|---|---|---|
| A | Token source and generator | everything |
| B | Shared team module and contrast test | C2 (avatars), F2 |
| C | Accent text, buttons, reveal, danger, padding | owner review of screenshots |
| D | Arabic type, small text | none |
| 6–7 | Verification, owner review, release | deploy |

Phases A and D can run in parallel with B. C needs B for the avatar part. The owner's decisions in section 9 gate the merge of C2, C3 and B's team steps.
