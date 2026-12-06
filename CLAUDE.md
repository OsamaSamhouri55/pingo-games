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
- **Design system or tokens**: product-designer:design-system. **Brand**: creative-director:brand-system.
- **UX flow, screens or handoff**: product-designer:ux-discovery, then product-designer:ui-design, then product-designer:review-and-handoff.

### Requirements, planning and product
- **pm-copilot:prd-writer** and **pm-copilot:prd-reviewer**: write and review a PRD.
- **pm-copilot:brainstorm**, **pm-copilot:product-context**, **pm-copilot:product-design**: early thinking on a feature.
- **pm-copilot:decision-log**: record a decision the team made.
- **pm-copilot:jira-tickets**, **pm-copilot:pm-trackers**, **pm-copilot:pm-documents**, **pm-copilot:stakeholder-comms**, **pm-copilot:management-deck**: planning artefacts for others.
- **pm-copilot:competitive-intel**: competitor research.
- **creative-director:creative-brief** and **creative-director:art-direct**: a brief for a visual piece.

### Code quality, tests and assurance
- **Fixing findings** (app-assurance): app-assurance:fix-findings, given the finding IDs. It writes the failing test first.
- **Full check before a release or after big changes**: app-assurance:full-test-cycle. It runs security, QA, accessibility, performance, API and architecture reviews.
- **Single reviews**: app-assurance:security-review, qa-testing, accessibility-i18n, performance-review, api-data-devops, architecture-review, business-validation.
- **Simplify changed code**: simplify (quality only).
- **Review the diff for bugs**: /code-review at the default level. The max and ultra levels only when the user asks. Never launch /ultrareview yourself, because it is billed.
- **Security audit of a codebase**: security-audit, or app-assurance:security-review for a review of the app. Run the full workflow only when asked for a full audit or a pen test.
- **Anthropic API code**: claude-api. Use it for any code that calls Claude, and for model IDs and prices.
- **Launch and drive the app** to confirm a change works: run. Pingo's browser tests (Playwright) are the project rule, so run them too.

### Workflow and repo operations
- **/ship and /steward**: only when the user types them. Never start them yourself. ship commits, pushes and opens a PR; steward watches it. Neither merges.
- **/schedule** and **/loop**: only when the user asks for a recurring or timed task.
- **claude-approvals** (.claude/approvals.yml): before changing that file or a classifier.
- **fewer-permission-prompts**, **update-config**, **keybindings-help**: only when the user asks about settings or shortcuts.
- **plugin-authoring**: only when the user asks to make a mod, theme or hook for Claude itself.
- **init**: only when the user asks to set up a project's context.

### Writing, content and documents
- **humanizer**: run it on any prose written for the user, every time.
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

