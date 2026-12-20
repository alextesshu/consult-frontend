# KAN-165 calendar session labels

## Provenance and diagnosis

- Jira KAN-165 was still Backlog, with no linked implementation or comments at inspection. No KAN-165 commit or PR was found in the inspected Git history, remote PR search, or calendar-related local worktree changes.
- Earlier [PR #96](https://github.com/alextesshu/consult-frontend/pull/96), head `f2122ed1f8f7807999fd8dcb78d11cf89088928e`, merged as `5ec2ed42106b880a88a7513acea8a7822d1fdfef`, addressed Calendar 3a short-event density. It is an ancestor of the deployed revision. It did not change the legacy calendar.
- Inspected staging frontend revision and this fix's base: `e9f42ef3c2dde82feebd71ed5ccf326b689b51ac`. The previous work was present; KAN-165 itself was missing. Calendar 3a hid client names in micro events, and larger cards retained single-line clipping. Legacy stacked three rows inside short events and imposed a 24px minimum height.
- A read-only, ID-scoped staging check confirmed synthetic Session 92 still exists: completed, 15 minutes, specialist timezone Europe/Kyiv. No fixture was changed. Authenticated staging browser reinspection was blocked because the earlier disposable browser session and generated credentials were unavailable. No verification or permissions were bypassed.
- Design reference: `claude-design-2026-10-23-4ff7cedd`, archive v6.6 / contents v6.7, SHA-256 `4ff7cedd41f829306facd154e0a2af189b2e2cce3af3c786b6e4fb913149a347`. This change retains the existing design and calendar interactions.

## Change

Both fixed-height calendars use one label whose rows depend on the actual rendered container size. The smallest layout keeps the start time and client name together. Taller cards show the time range, two name lines and, when space permits, status. The full accessible description and existing details interaction remain available. Privacy-mode labels remain anonymous.

Legacy timed events use their exact allocated duration instead of a minimum height. Availability windows keep their existing minimum height. Overlap widths are shared within each transitively overlapping group; unrelated appointments retain their available width. Legacy mobile names wrap rather than disappear behind a one-line ellipsis.

Very narrow week columns still require horizontal ellipsis. The name is never removed to make room for time or status. No booking data, APIs, flags, entitlements or billing behavior changed.

## Browser evidence

These are **local browser captures of the actual application components using synthetic in-memory GET responses**, not authenticated staging E2E results. The baseline source has the same tree as deployed `e9f42ef`: `61b59ca1aa994b8fb7363a6533fe0e077d0d0e08`. The candidate uses this branch. The local adapter rejects mutations and unexpected routes; it has no staging credentials or API connection.

| Calendar | Desktop 1280px before / after | Mobile 390px before / after |
| --- | --- | --- |
| Legacy | [Before](before-legacy-1280.png) / [After](after-legacy-1280.png) | [Before](before-legacy-390.png) / [After](after-legacy-390.png) |
| Calendar 3a | [Before](before-calendar3a-1280.png) / [After](after-calendar3a-1280.png) | [Before](before-calendar3a-390.png) / [After](after-calendar3a-390.png) |

The harness covers 15/30/45/50/60-minute events, long names, adjacent and overlapping events, multiple statuses, and a Session-92-shaped synthetic appointment. An additional 50-minute name fixture was added during inspection, so early baseline captures can contain fewer fixtures. Browser device emulation was used, not a physical phone.

Browser-measured final results at 1280px: **9/9 legacy and 9/9 Calendar 3a labels fit their vertical allocation**, with visible name and time. The legacy 50-minute case uses two name lines. The baseline showed clipping in 8 legacy cards and missing names in 4 micro Calendar 3a cards. Candidate name contrast was at least 4.90:1 (legacy) and 7.85:1 (Calendar 3a), calculated from captured computed colors, including past-event opacity. Mobile screenshots show wrapped names; opening the synthetic legacy session still exposes the full name/time and existing details link.

Raw before/after `*-1280-metrics.json` files contain browser geometry and computed colors. `nameFits`/`timeFits` measure vertical containment. `nameClamped` is a diagnostic scroll-height comparison and can report a one-pixel font-rounding difference; it is not itself a pass/fail assertion or proof that every horizontal name fits without ellipsis.

## Validation

- The new micro-event name assertion failed on the old code, then passed with the fix.
- Targeted command: `npm run test:run -- src/components/CalendarSessionLabel.spec.ts src/components/calendar-v2 src/views/SlotsView.spec.ts src/views/SlotsView.layout.spec.ts` — **244 tests passed, 9 files**.
- `npm run build` — PASS; existing bundle-size warning remains.
- `node scripts/check-pricing-preview-build.mjs dist production` — PASS.
- `git diff --check` — PASS.
- `npm run typecheck` — FAIL with **9 existing diagnostics**, identical to a forced check of the unchanged baseline tree. They are in discovery/work-queue/client-view files outside this change; no new diagnostic was introduced. They were not repaired in this scoped PR.
- No lint script or lint configuration is provided by the repository.
- Full-suite and exact PR CI results are recorded in the PR. One intermediate full run had a brittle serialized-percentage assertion failure; it was replaced with a numeric tolerance assertion. This does not alter layout behavior.

Remaining acceptance: authenticated staging reinspection of Session 92 after a separately approved deployment, physical-device/Safari review, and physical keyboard review. This task performs no deployment, merge, fixture mutation or Jira transition.
