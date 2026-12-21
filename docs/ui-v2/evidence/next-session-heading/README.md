# Next-session card: complete heading

Base: `eab0fc546e85d103d8f9c7d787606f1cf6a421ff` (dev).
Design reference: `claude-design-2026-10-23-4ff7cedd`, archive v6.6 / contents v6.7,
SHA-256 `4ff7cedd41f829306facd154e0a2af189b2e2cce3af3c786b6e4fb913149a347`.
This is a scoped layout correction, retaining typography, spacing and tokens.

## Cause and fix

`CalendarNextAction.vue` renders the nearest session in the 420px desktop column.
The shared heading style used `white-space: nowrap`, hidden overflow and ellipsis,
while the CTA occupied the second column across all three text rows. This cut
the actual start time off the heading (reproduced as `Найближча — завтра 0…`).

A presentation-only `is-session` class enables wrapping for session headings.
The card is an inline-size container: when its content width is at most 520px,
the heading/date span both columns and the CTA shares only the final state row.
Wider cards retain the original side CTA, avoiding unnecessary vertical growth.
The existing phone layout remains one column. Client name, status, format,
timezone formatting and the session link are unchanged. Action/non-session
headings and all calendar event-grid/highlight rules are unchanged.

## Executed checks

- Targeted Vitest: **254/254 PASS**, 11 files, including four new heading/layout
  cases, Calendar v2, KAN-165 labels, confirmed styles and legacy regressions.
- Build, production pricing-preview exclusion and `git diff --check`: PASS.
- Typecheck: the same 9 pre-existing discovery/work-queue/client-view errors as
  the unchanged baseline; zero new diagnostics. No lint command/config exists.
- Chromium synthetic component harness: **15/15 candidate cases PASS** across
  1280/1560/820/390/440px and today/tomorrow/another-day sessions with a long
  client name. The baseline reproduced heading truncation in **6** cases.
- Browser assertions cover full heading/date/time visibility, retained full
  name/status/online format, no horizontal overflow, no heading/CTA intersection
  and keyboard focus on the existing session link. Glyph bounds are checked
  against the card's visible bounds (font ink can extend beyond a line box).
- A wide-card short-name control retained exactly **104.390625px** height before
  and after. An initial unconditional lower CTA increased this height; the final
  container query preserves the compact wide layout.

The harness imports the actual component and styles, with synthetic props and
the existing `.pc2-cal__top` grid. It has no API client or credentials; Chromium
blocks external requests. These are local Chromium checks, not staging E2E.
The navigation area is a neutral fixture placeholder. After captures include
keyboard focus. No staging/production operations or fixture changes occurred.

## Before / after

| Width | Tomorrow (reported defect) | Today / other day |
| --- | --- | --- |
| 1280 | [Before](before-1280-tomorrow.png) / [After](after-1280-tomorrow.png) | [Today](after-1280-today.png) / [Other](after-1280-other.png) |
| 1560 | [Before](before-1560-tomorrow.png) / [After](after-1560-tomorrow.png) | [Today](after-1560-today.png) / [Other](after-1560-other.png) |
| 820 | [Before](before-820-tomorrow.png) / [After](after-820-tomorrow.png) | [Today](after-820-today.png) / [Other](after-820-other.png) |
| 390 | [Before](before-390-tomorrow.png) / [After](after-390-tomorrow.png) | [Today](after-390-today.png) / [Other](after-390-other.png) |
| 440 | [Before](before-440-tomorrow.png) / [After](after-440-tomorrow.png) | [Today](after-440-today.png) / [Other](after-440-other.png) |

All 30 captures and [raw measurements](results.json) are retained here.
Exact automatic PR CI results are recorded in the PR description.
