# Staging Home pricing preview

This is an informational presentation of the approved 2027 model, not a catalog
publication or activation. It reuses PublishedOfferCards and the existing typed
synthetic catalog fixture. No offer-catalog cache, checkout capability, billing
rule, environment configuration or feature flag is modified.

## Viewing after a separately approved staging deployment

1. Use the existing staging build convention: mode `staging`, canonical API
   `https://staging-api.proconsult.space/api` (a trailing slash is also accepted).
   The existing build-time preview gate is reused; no new flag is needed.
2. Sign in normally with an existing ADMIN account on staging.
3. Open `https://staging.proconsult.space/pricing-preview/home?ui=v1#pricing`
   or `https://staging.proconsult.space/pricing-preview/home?ui=v2#pricing`.
4. Compare the informational START/PRO cards and conditional January banner
   with the current pricing below. Month/year controls change presentation only;
   no purchase actions exist. All preview offers are unavailable.

The normal `/` route, its navigation and trial copy remain unchanged. Query
parameters cannot enable preview on `/`. If the API has published offers, Home
uses those offers rather than injecting synthetic terms. An inactive, empty or
failed catalog retains the existing pricing fallback.

The existing standalone ADMIN preview remains at `/pricing-preview?ui=v1`
and `/pricing-preview?ui=v2`. Its existing synthetic design-review behavior is
preserved. Neither route exists in a production build, including a production
build accidentally configured with a staging API URL. The Home preview module
and its synthetic fixture are excluded by the same compile-time boundary.

Production verification: `npm run build`, then
`node scripts/check-pricing-preview-build.mjs dist production`.
Staging verification (PowerShell, process-local build input only):

```powershell
$previousPreviewApi = $env:VITE_API_BASE_URL
try {
  $env:VITE_API_BASE_URL = 'https://staging-api.proconsult.space/api'
  npm run build -- --mode staging --outDir artifacts/pricing-preview-staging
  node scripts/check-pricing-preview-build.mjs artifacts/pricing-preview-staging staging
} finally {
  if ($null -eq $previousPreviewApi) {
    Remove-Item Env:VITE_API_BASE_URL -ErrorAction SilentlyContinue
  } else {
    $env:VITE_API_BASE_URL = $previousPreviewApi
  }
}
```

This PR does not authorize merge, deployment, published pricing or payment activation.
