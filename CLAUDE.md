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
- **Deploys are manual.** Production deploys only run by hand: Actions → `deploy` → Run workflow (`workflow_dispatch`). Merges to `main` do not deploy. Whenever a change needs a deploy, tell the owner to run it by hand, and do not expect or wait for an automatic one.
- Don't copy copyrighted art or text. Credit Secret Hitler as its licence requires.
- Build for the long-term vision (PLAN.md section 9). Don't build online mode, accounts or a board-game editor yet, but never make a choice that blocks them.

## Skills and plugins
Use the installed skills when they fit the task. Load a skill with the Skill tool before doing the work, and say which one you used. If a request matches none, say so and carry on. Never run a skill marked "user types it" or "asked by name" unless the user did.

### Building or changing anything people see (web pages, app screens, components, motion)
For any UI, load the matching skills below. Pages and screens use taste-skill; polish and motion use the Emil skills; break-ui runs before a screen is called done.
- **impeccable**: any UI design, redesign, critique, audit or polish. Read its craft floor before editing UI.
- **taste-skill** (design-taste-frontend): landing pages, marketing and public pages, and app screens or dashboards. Its app-screen rules apply to dashboards, settings and admin views.
- **emil-design-eng**: component craft and polish.
- **animate**, **animate-expo** (React Native/Expo only), **apple-design**: when adding motion, gestures or transitions.
- **animation-performance**: when motion is janky.
- **mobile-native**: for web apps used on phones.
- **break-ui**: stress-test every screen with worst-case data before calling it done.
- **remove-animations**, **improve-animations**, **find-animation-opportunities**, **animation-vocabulary**: motion audits and reference.
- **write-swift**: for any Swift code.
- **Asked by name only:** review-animations, prototype, pick-ui-library.
- **Design critique of a finished design** (slide, post, page): creative-director:design-audit.
- **Brand and visual briefs** (creative-director): creative-director:brand-system for a brand, creative-director:creative-brief for a brief, creative-director:art-direct to direct a visual piece.

### Code quality and tests
- **Simplify changed code**: simplify (quality only).
- **Review the diff for bugs**: /code-review at the default level. The max and ultra levels only when the user asks. Never launch /ultrareview yourself, because it is billed.
- **Anthropic API code**: claude-api. Use it for any code that calls Claude, and for model IDs and prices.
- **Launch and drive the app** to confirm a change works: run. Pingo's browser tests (Playwright) are the project rule, so run them too.

### Workflow and repo operations
- **/ship and /steward**: only when the user types them. Never start them yourself. ship commits, pushes and opens a PR; steward watches it. Neither merges.
- **/schedule** and **/loop**: only when the user asks for a recurring or timed task.
- **claude-approvals** (.claude/approvals.yml): before changing that file or a classifier.
- **fewer-permission-prompts**, **update-config**, **keybindings-help**: only when the user asks about settings or shortcuts.
- **plugin-authoring**: only when the user asks to make a mod, theme or hook for Claude itself.
- **init**: only when the user asks to set up a project's context.

### app-assurance (the review and fix team)
Run these for a review of the whole app. Each one writes its findings to `.assurance/<run>/` in the repo. That folder stays local and is not committed, by the owner's decision.
- **app-assurance:full-test-cycle**: the whole check (security, QA, business, performance, accessibility and i18n, API and DevOps, architecture) and one go/no-go report. Use it before a release or after large changes.
- **app-assurance:security-review**: OWASP, auth, tenant isolation, secrets, dependencies. Proves each issue with a safe test against local or staging only.
- **app-assurance:qa-testing**: test plan, functional and edge cases, tests written in the project's own framework.
- **app-assurance:accessibility-i18n**: WCAG 2.2 AA, screen readers, keyboard, Arabic and RTL.
- **app-assurance:performance-review**: Core Web Vitals, bundle size, slow queries, reliability. Load tests only with approval.
- **app-assurance:api-data-devops**: API compatibility, migrations, backups, CI/CD gates, observability.
- **app-assurance:architecture-review**: boundaries, coupling, data model, refactor roadmap. Read-only.
- **app-assurance:business-validation**: checks the app against the PRD and acceptance criteria, per role.
- **app-assurance:fix-findings**: fixes findings the user has approved, one per branch. Rules: only the approved IDs; the finding's test fails first and passes after; smallest fix in the project's style; no drive-by refactors; never delete a test to get green; open a PR, and merge only when the user says "merge it".

### product-designer (UX and UI)
- **product-designer:ux-discovery**: problem, users, journeys, information architecture, flows. Use first for a new feature.
- **product-designer:ui-design**: screens in wireframe, hi-fi or prototype form, with every state, RTL and LTR, light and dark, and WCAG. Pingo's rules apply: 48px tap targets, TV text readable from 3 metres.
- **product-designer:design-system**: tokens, type scales, components and colour contrast checks.
- **product-designer:review-and-handoff**: scored review of a screen and specs for developers. Use it before a build starts and for design QA after.
- **product-designer:product-designer**: the end-to-end path when the request spans discovery to handoff.

### pm-copilot (product management)
- **pm-copilot:product-context**: load the product's context first, so the other pm-copilot skills work from the same facts.
- **pm-copilot:brainstorm**: options for a problem, before deciding.
- **pm-copilot:prd-writer**, then **pm-copilot:prd-reviewer**: write a PRD, then review it.
- **pm-copilot:decision-log**: record a decision and its reason when the team makes one.
- **pm-copilot:jira-tickets**: turn a PRD into tickets for the tracker.
- **pm-copilot:pm-trackers**, **pm-copilot:pm-documents**: status trackers and written documents.
- **pm-copilot:stakeholder-comms**, **pm-copilot:management-deck**: updates and decks for stakeholders.
- **pm-copilot:competitive-intel**: competitor research with sources.
- **pm-copilot:product-design**: product-level design decisions before the UI work starts.

### Writing, content and documents
- **humanizer**: use it whenever we write text anywhere: replies to the user, documents, PR descriptions, commit messages, PROGRESS.md, README, messages to other people, and any copy the app shows. Run it on the finished text before it is handed over. Translated UI strings still go through the i18n files, and humanizer runs on the English and Arabic text before it goes in.
- **linkedin-writer**: LinkedIn posts for the owner.
- **docx**, **pdf**, **pptx**, **xlsx**, **docs**: when the deliverable is that file type. Otherwise write Markdown.
- **dataviz**: before any chart, graph or dashboard visual.
- **business-deck** (and its focused deck-* skills), **majed-live-stage:live-stage-deck**: presentations.
- **content-engine-v5** skills (carousels, covers, posts, publishing): social content.
- **majed-video**, **majed-davinci**, **anthropic-skills:video-ad-editor**: video, motion graphics and ad edits.
- **artifact-design**, **artifact-diagramming**, **artifact-capabilities**: before writing any artifact page.
- **deep-research**: multi-step research with sources.
- **google-workspace**, **project-files-manager**, **import-memory**, **morning**: tools for the owner's Google, Claude project files and memory.
- **exam-study-pack**: study material from lecture notes.
- **skill-creator**: when the user asks to make a new skill.

### Browsers and computers
- **built-in-browser**, **chrome-browser**: web pages in the browser. Use them only when the user asks.
- **computer-use**: only when the user asks to operate the desktop.

### Before calling anything done
- Run the project's tests (Vitest for the engine and server, Playwright for the games).
- For UI: break-ui on the worst-case data, then a look at each screen.
- For a fix: the finding's own test must pass.

