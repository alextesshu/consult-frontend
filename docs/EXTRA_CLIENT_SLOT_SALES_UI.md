# Extra client slot sales UI — release preparation only

Companion backend adds a public no-store GET capability at
`/api/billing/extra-client-slot-sales/` and `extra_slot_sales` in the private
active-client snapshot. Backend must deploy first. No activation flag or
cutoff date is embedded in this frontend. Installation does not close sales.

The backend controls `sales_open`, `reason`, `closes_at` and `evaluated_at`.
Open policies with an approved future cutoff arm a server-relative local timer;
there is no polling and browser timezone is irrelevant. Timers are disposed on
unmount. A closing private snapshot or server 409 cannot be reopened by a stale
public response. An unavailable public capability is not advertised as open;
private quota rights remain visible and the backend remains authoritative.

After closure, Billing hides the new request button, quantity selector and
200 UAH marketing; keeps granted capacity and pending/latest requests; uses
separate closure copy, not "maximum quota reached". App hints, public Tour/Home
advertising and the optional expansion phrase in Signup follow the same policy.
Signup actions and trial promises are unchanged. PRO/LEADER prices and actual quotas are
unchanged. Shared Billing and App are covered in both v1/v2 modes. No rollout,
auth, booking, downgrade, trial or beta behavior changes.

Design reference is the existing approved snapshot
`claude-design-2026-10-23-4ff7cedd` (v6.6/v6.7), archive SHA-256
`4ff7cedd41f829306facd154e0a2af189b2e2cce3af3c786b6e4fb913149a347`.
This task changes business availability/copy only; no snapshot, brand, layout
or design-system replacement is authorized or performed.

## Separate activation acceptance

- Obtain backend legacy obligation decisions/verification route first. Ordinary
  admin approval after cutoff is review-required, not a payment confirmation.
- Approve enable AND exact aware UTC cutoff separately; proposed timestamp
  `2026-12-31T22:00:00Z` is not authorization to change active configuration.
- Deploy backend then frontend under separate approval, initially inactive.
- Verify guest Tour/Home/Signup, specialist Billing and quota notifications in v1/v2;
  preserve existing slot counts, pending/latest requests and ordinary plan CTAs.
- Reload after activation configuration changes and check live boundary behavior.
  An already-open document cannot discover a previously unannounced configuration
  change without another request; any stale POST is still rejected by the backend.
- Run browser acceptance at desktop/mobile widths with synthetic identities only,
  including offline capability, boundary, server 409 and navigation/remount.
- No staging acceptance, business mutations, deployment or policy activation is
  performed as part of this PR. Unit fixtures are not authenticated acceptance.
