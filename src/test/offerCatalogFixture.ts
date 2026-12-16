import type { OfferCatalog, PricingOffer } from '../lib/offerCatalog'

// Synthetic terms only. Also reused by the build-isolated staging preview.
export function publishedCatalog(): OfferCatalog {
  const base: PricingOffer = {
    offer_id: 'start', version: 1, plan: 'START', currency: 'UAH', amount_minor: 0,
    access_duration: null, active_client_limit: 3, sales_window: null,
    available: true, unavailable_reason: null,
    legacy_grants: { policy: 'preserve_existing', automatic_conversion: false, automatic_expiry: false, entitlement_resolution: 'existing_canonical_service' },
  }
  const monthly: PricingOffer = { ...base, offer_id: 'pro_monthly', plan: 'PRO', amount_minor: 49000, active_client_limit: 20, access_duration: { unit: 'calendar_month', count: 1 } }
  return { schema_version: 1, status: 'published', reason: null, offers: [
    base, monthly,
    { ...monthly, offer_id: 'pro_yearly', amount_minor: 490000, access_duration: { unit: 'calendar_month', count: 12 } },
    { ...monthly, offer_id: 'pro_new_year', amount_minor: 199000, access_duration: { unit: 'calendar_month', count: 6 }, sales_window: { starts_at: '2026-12-31T22:00:00Z', ends_at: '2027-01-31T22:00:00Z', end_exclusive: true } },
    { ...base, offer_id: 'leader', plan: 'LEADER', amount_minor: null, active_client_limit: 60, available: false, unavailable_reason: 'NOT_FOR_SALE' },
  ] }
}

export const inactiveCatalog: OfferCatalog = { schema_version: 1, status: 'not_activated', reason: 'OWNER_APPROVAL_REQUIRED', offers: [] }
