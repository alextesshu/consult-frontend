# Staging pricing preview (KAN-169)

After a separately approved staging deployment, sign in with an existing staging
ADMIN account and open `/pricing-preview`. Use `?ui=v2` for the existing v2 opt-in;
a fresh context retains v1. The existing login/role guards apply. No account,
role, environment flag, catalog, entitlement or checkout is changed by this page.

The page reuses `PublishedOfferCards` and the KAN-169 synthetic offer fixture.
Its warning makes clear that all terms, including the example January window,
are synthetic design data, not an offer to pay. There are no purchase controls
or catalog overrides. Home, Billing and Tour continue to use the real API and
their existing inactive/error fallback.

The shared composition contains START and one PRO card with a month/year
selector, plus a separate published New Year promo banner. Leader is excluded
from new sales presentation; existing account access is unchanged. Prices,
client limits, calendar durations, savings, dates and availability come from
the supplied offer rows. Backend availability wins over browser time.

The preview alone supplies a clearly labeled test-terms slot: no automatic
renewal and once per specialist. These owner-approved preview terms are not
API fields and are never supplied by Home/Billing/Tour. They must not be used
as a runtime checkout contract without a separate approved backend contract.

## Build boundary

Both conditions are required at **build time**:

- Vite mode is `staging`.
- `VITE_API_BASE_URL` is exactly `https://staging-api.proconsult.space/api`
  (with an optional trailing slash).

The existing Docker build argument already separates staging from production.
The Dockerfile selects staging mode only for those exact staging API inputs;
all other inputs use production mode. No Compose or deployment script change
is required. The Vite check is independent and fails closed for other inputs.

Normal `npm run build` uses production mode and excludes the preview even if
given the staging API URL. Production Docker inputs also exclude it. The gated
lazy import lets Rollup remove the route, view and fixture from production
output. Browser hostname, query parameters and storage cannot enable it.
CI checks production artifact exclusion immediately after its standard build.
The Docker context includes only the shared synthetic fixture from `src/test`;
the remaining test files stay excluded and no fixture is shipped in production JS.

For isolated local visual checks, build with the canonical staging API setting:

```powershell
$env:VITE_API_BASE_URL='https://staging-api.proconsult.space/api'
npm run build -- --mode staging
```

Use synthetic API/authentication fixtures and block external/mutation requests
when reviewing locally. This command does not deploy or activate offers.
