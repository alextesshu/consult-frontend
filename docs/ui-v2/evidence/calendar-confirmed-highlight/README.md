# Confirmed calendar session highlight

Base: `62ad16771828d3b53a2abe19fada5baba4d261d3` (`dev`, including KAN-165).
Design reference: `claude-design-2026-10-23-4ff7cedd`, archive v6.6 / contents v6.7,
SHA-256 `4ff7cedd41f829306facd154e0a2af189b2e2cce3af3c786b6e4fb913149a347`.
The owner's scoped confirmed-session color request is the approved adjustment.

## Scope and tokens

- Legacy: add a presentation class only for persisted `CONFIRMED` session events; style both desktop events and mobile buttons.
- Calendar 3a: style existing confirmed classes, excluding muted availability cards. Existing reschedule/missing-link rules keep precedence.
- Reuse `--pc-info-soft` (v1 `#e9f2fb`, v2 `#eef4fa`), `--pc-info-border` (`#8bb8dd`), `--pc-info` (`#2f6fa8`) and `--pc-navy-900` (`#12345a`). No new tokens.
- A 3px inset shadow adds the left accent without changing border width, padding or event geometry. Hover/focus border uses the existing info color; existing focus outlines and legacy selection remain.
- KAN-165 labels, other statuses, booking/session logic, APIs, privacy payloads and feature flags are unchanged.

## Executed validation

- Targeted Vitest: **250/250 PASS**, 10 files (shared label, calendar-v2, SlotsView and layout, plus confirmed paint/contrast regression tests).
- `npm run build`: PASS; existing large-chunk warning.
- Production pricing-preview exclusion check: PASS.
- `git diff --check`: PASS.
- `npm run typecheck`: 9 existing errors, identical to the unchanged baseline diagnostics in discovery/work-queue/client-view files. No new error. Repository has no lint command/configuration.
- Headless Chromium 161, isolated actual-component harness: **9 before/after comparisons PASS**, 18 screenshots. Legacy UI v1/v2 and Calendar 3a at 1280/390/440px. Same synthetic events and viewport per pair.
- Browser assertions: unchanged card height/width/top/left; visible time/name rows; confirmed-only color changes; other statuses' paint unchanged; hover border, keyboard focus-visible and legacy selection; availability anonymity/no accent at all three widths. Transition assertions wait for the CSS color transition before checking the final value.
- Confirmed navy text contrast: **11.15:1 in v1**, **11.39:1 in v2**, above WCAG AA 4.5:1. Unit coverage also checks the existing 0.85 past-event opacity against a white backing.

The harness renders actual SlotsView, CalendarTimeGrid and CalendarAgenda with synthetic 15/30/45/50/60-minute events, long names, adjacent and overlapping events and unchanged scheduled/completed controls. Its in-memory adapter accepts only fixture GETs; browser routing blocks external requests. No staging credentials, real records or runtime operations were used. Narrow desktop week columns retain the existing KAN-165 ellipsis where the full name cannot physically fit; mobile names wrap. Geometry and horizontal-overflow measurements are recorded in [results.json](results.json); existing legacy mobile page overflow is unchanged from baseline and is outside this paint-only change.

## Before / after screenshots

| Calendar | 1280px | 390px | 440px |
| --- | --- | --- | --- |
| Legacy, UI v2 | [Before](before-legacy-1280.png) / [After](after-legacy-1280.png) | [Before](before-legacy-390.png) / [After](after-legacy-390.png) | [Before](before-legacy-440.png) / [After](after-legacy-440.png) |
| Legacy, UI v1 | [Before](before-legacy-v1-1280.png) / [After](after-legacy-v1-1280.png) | [Before](before-legacy-v1-390.png) / [After](after-legacy-v1-390.png) | [Before](before-legacy-v1-440.png) / [After](after-legacy-v1-440.png) |
| Calendar 3a | [Before](before-3a-1280.png) / [After](after-3a-1280.png) | [Before](before-3a-390.png) / [After](after-3a-390.png) | [Before](before-3a-440.png) / [After](after-3a-440.png) |

These screenshots are local synthetic browser evidence, not authenticated staging acceptance. Physical mobile/Safari review remains manual. No merge or deployment is part of this task. Exact PR CI is recorded in the PR description.
