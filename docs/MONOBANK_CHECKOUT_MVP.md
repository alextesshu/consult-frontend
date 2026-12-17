# Monobank checkout integration (inactive MVP)

Authenticated Billing opts the existing PublishedOfferCards into a checkout
control. It is hidden unless both the backend capability is true and the exact
offer is available. Home/Tour and the staging ADMIN preview remain informational.
No new design, unpublished pricing switch or replacement of the legacy checkout
is introduced. Both UI versions use the same control.

Only offer ID/version and a UUID idempotency key are posted. No amount, owner or
card data is sent. A key survives retries in the mounted UI; the server reuses
an existing open invoice when reopening the page. Only the allowlisted monobank
payment URL is followed. An uncertain reservation leads to the server status page.

The authenticated specialist-only return route is `/cabinet/billing/payment`.
It ignores redirect success claims and queries the owner-authorized operation.
Only PAID displays success. Pending/error/review states are localized; status is
rechecked manually, without automatic polling or a new checkout request. The
backend performs the authoritative bank status reconciliation and access grant.

Requires the companion backend Draft PR's `/api/billing/monobank/` endpoints.
Old/missing capability (including 429/network failures) fails closed, with no
new purchase action. Catalog `not_activated` retains the old 990 UAH interface.
The backend remains test-only/disabled and all offers remain unpublished. No
activation, merchant token, real charge or deployment is included in this PR.
