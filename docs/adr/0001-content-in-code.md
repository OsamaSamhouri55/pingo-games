# ADR 0001: question and word banks live in code, not in D1

Status: accepted (1 Dec 2026). Records a decision that was made in code before this note existed (ARCH-010).

## Context
PLAN.md section 4 planned the content (question packs, lists, locations, presets, custom games) in D1, with an admin
editor. Migration 0001 created those tables. The app shipped the banks as TypeScript in the game packages
(packages/games/*/src, for example seen-jeem pack-*.ts, five-right prompts.ts, one-hint words.ts). The D1 tables were
never used: the remote database has no rows in them.

## Decision
- Question and word banks are TypeScript modules in the game packages. The owner reviews them through the repository.
- A bank entry has a stable id, assigned once (ARCH-007). Seen history is keyed by that id.
- The D1 content tables (packs, questions, lists, locations, presets, custom_games, game_history, admin_attempts) stay unused
  until a decision to move content to D1 is recorded in a new ADR. features is seeded and not read.

## Consequences
- Adding or changing content is a code change and a deploy. There is no admin editor.
- A bank change does not touch the database. Seen history follows the stable ids.
- The unused tables are a known gap between PLAN.md and the code. They are recorded here so they are not mistaken for
  live storage. Dropping them is a separate decision, to be made with the owner.

## Revisit when
The owner wants to edit content without a deploy, or to share packs between players (PLAN section 9.1, content ownership).
