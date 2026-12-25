# Pingo components (v1.0.0-draft)

Written for: the developers working in apps/web and the owner reviewing the system.
Values are the captured ones from `apps/web/src/index.css` unless marked **Proposed**. Token names are in `tokens.json`.

Stack: React + Vite + Tailwind, with shadcn/ui as the target mapping. The app has no Flutter build in PLAN.md, so the Flutter mapping is not included.

## 1. Button
- **Anatomy:** container, label. No icon slot in use today.
- **Variants:** `default` (surface fill), `primary` (primary fill, hard shadow), `ghost` (surface fill, 2 px strong border, hard shadow), `danger` (transparent, danger text, 1 px tinted border).
- **Sizes:** md 56 px high (captured). `danger` is 44 px, which is below the 48 px rule in CLAUDE.md. **Proposed:** raise to 48.
- **Tokens:** radius `md` 12, padding-x 24 (`--space-5`; was 22, off the 4-pt grid), label 18 px / 700, colours from `primary` / `on-primary` / `surface` / `outline` / `error`.
- **States:** default, pressed (scale 0.97), disabled (opacity `disabled` 0.5), focus-visible (browser ring; no explicit style, **Proposed:** 3 px `focus-ring` outline, 2 px offset).
- **Issue:** the `default` variant is white on a white card in light mode, so its edge is invisible (1.0:1). **Proposed:** add a 2 px `border` (or `outline`) to the default variant.
- **Behaviour:** native `<button>`; the label is the accessible name. `aria-pressed` on toggles (chips).
- **RTL:** label centred; no icon to mirror.
- **shadcn:** `Button` with variants `default`, `default` + `border`, `destructive` (danger), size `lg` (56 px).

## 2. Choice chips (segmented options)
- **Anatomy:** group label (`stepper-label`) + wrapping row of buttons.
- **Variants:** selected = `primary`, unselected = `ghost`. Uses `aria-pressed`.
- **Tokens:** min-height 48 (`component.chip.min-height`), 17 px label.
- **States:** default, selected, pressed, focus-visible, disabled.
- **Behaviour:** one selection; the group label names the set. Wraps on narrow phones.
- **RTL:** chips flow start to end; text is centred within each chip.
- **shadcn:** `ToggleGroup` (single), or `Button` pairs with `aria-pressed`.

## 3. Stepper (number with − and +)
- **Anatomy:** label, − button, value, + button, optional seconds/minutes switch.
- **Tokens:** − and + are 48 px wide minimum, 24 px glyph; value 22 px / 700, tabular numerals.
- **States:** at min or max, the matching button is disabled. Editable value takes a number input.
- **Behaviour:** aria-labels read "label −" and "label +". The value input is labelled by the label.
- **RTL:** the − / + order follows the visual order. Confirm the − stays on the start side. **Check:** the buttons read "−" then "+" in both directions; this is a numeric control, so keep the order fixed (Opinion; test with an Arabic user).
- **shadcn:** `Input type="number"` with two `Button` (ghost, icon) on either side.

## 4. Input
- **Anatomy:** label above, input, optional helper or error line (`.error`, 16 px, danger colour).
- **Tokens:** height 56, radius `md`, 2 px `border-strong`, 20 px text, padding-x 16.
- **States:** default, focus (3 px `focus-ring` outline, 1 px offset), error (`error` text and icon, not colour alone), disabled.
- **Behaviour:** `inputMode` per field (numeric for codes). Room codes and URLs stay LTR (`dir="ltr"`).
- **RTL:** text aligns to start; codes and numbers stay LTR.
- **shadcn:** `Input` (use `dir="ltr"` for codes), `Label`, `FormMessage`.

## 5. Card
- **Anatomy:** surface, 2 px `border`, content block.
- **Tokens:** radius `lg` 16, padding 24 (`--space-5`; was 20, on the 4-pt grid but with no token), background `surface`.
- **States:** default. Interactive cards (`role-card`, `og-card`, `picker-card`) need a focus-visible ring, which they already have.
- **Issue:** the `reveal` card's dashed border uses `surface-2`, which is white on white in light mode. It cannot be seen (1.0:1). **Proposed:** `outline` (5.9:1 on white) for the dashed border.
- **shadcn:** `Card`, `CardContent`.

## 6. Avatar and player row
- **Anatomy:** circle avatar with initials, name, state tag (host, offline, tag).
- **Tokens:** avatar 40 px (56 on TV), initials 16 px / 700, ink from `on-team-N`, team colour from `team-N`.
- **Issue:** avatars use `on-accent` (#1C1C1C) on every team colour. In light mode, four team colours fail (3.0–4.2:1). **Proposed:** use `on-team-N`, and darken team-1, 8 and 10 in light (see tokens `proposed`).
- **States:** default, offline (opacity 0.45), host tag.
- **Behaviour:** the name is a text node, so screen readers read it. Avatars are `aria-hidden` (initials repeat the name).
- **RTL:** avatar at the start, name follows; the offline tag is at the end.
- **shadcn:** `Avatar`, `AvatarFallback`, `Badge`.

## 7. Collapsible section (rules)
- **Anatomy:** summary row (56 px) with label and chevron, body.
- **Tokens:** border 2 px `border-strong`, radius `md`, chevron in `accent` (**Proposed:** `accent-text` in light, the gold fails 2.25:1).
- **States:** default, hover (8 % primary tint), focus-visible (3 px ring), open (chevron turns 180°).
- **Behaviour:** native `<details>` (keyboard and screen reader for free). The chevron turns with `prefers-reduced-motion` off.
- **RTL:** chevron moves to the start side under `dir="rtl"`. **Check.**
- **shadcn:** `Collapsible` or `Accordion` (single).

## 8. Phase card, timer and TV headline
- **Anatomy:** kicker line, title (`phase-title`, up to 64 px), body text, timer.
- **Tokens:** title clamp 32–64 px / 800; timer clamp 64–140 px, LTR; the TV code 80–180 px with 0.12 em tracking (Latin code only).
- **Behaviour:** the timer is `aria-live="off"` (updating every second would flood screen readers). Phase titles are announced once.
- **RTL:** the timer stays LTR. The title is centred, so direction does not matter.
- **TV rule:** no essential text under 26 px. The minimum for body text is 18 px (player phones); no body text under 14 px anywhere.

## 9. Top bar and language toggle
- **Anatomy:** brand (Latin "Pingo"), sign-in state, sign-out, language toggle (52 px min), theme toggle.
- **Tokens:** brand 28 px / 700 with −0.01 em tracking (Latin only), 44 px on TV.
- **Known issue:** crowded on narrow phones (from PROGRESS.md). **Proposed:** wrap the sign-in name onto its own line under 380 px.
- **RTL:** the language label reads in its own language ("English" / "العربية"). The brand stays Latin.

## 10. Error line and notice
- **Anatomy:** one line of text, 16 px, danger colour, min-height 22.
- **Tokens:** `error` text, `error-bg` panel for notices.
- **Behaviour:** the line is `role="alert"` on submit failures (**Proposed**; not yet in code).
- **shadcn:** `Alert` (destructive).

## Do and don't
- **Do:** colour a control's state with text or an icon as well as a fill (the primary fill is the only cue for "selected" in chips today; add a check mark or `aria-pressed` styling).
- **Don't:** use `accent` as text on white. It fails at 2.25:1; use `accent-text`.
- **Don't:** add a fixed height to Arabic text. Let it wrap.
