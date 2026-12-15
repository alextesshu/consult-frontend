import { apiGet } from './api'

export interface PricingOffer {
  offer_id: string
  version: number
  plan: 'START' | 'PRO' | 'LEADER'
  currency: 'UAH'
  amount_minor: number | null
  access_duration: { unit: 'calendar_month'; count: number } | null
  active_client_limit: number
  sales_window: { starts_at: string; ends_at: string; end_exclusive: true } | null
  available: boolean
  unavailable_reason: string | null
  legacy_grants: {
    policy: 'preserve_existing'
    automatic_conversion: false
    automatic_expiry: false
    entitlement_resolution: 'existing_canonical_service'
  }
}

export interface OfferCatalog {
  schema_version: 1
  status: 'not_activated' | 'published'
  reason: string | null
  offers: PricingOffer[]
}

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function integer(value: unknown, min = 0): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= min
}

function awareDate(value: unknown): value is string {
  return typeof value === 'string' && /(?:Z|[+-]\d{2}:\d{2})$/.test(value) && Number.isFinite(Date.parse(value))
}

function validOffer(value: unknown): value is PricingOffer {
  if (!object(value) || typeof value.offer_id !== 'string' || !/^[a-z][a-z0-9_]{0,63}$/.test(value.offer_id)
    || !integer(value.version, 1) || !['START', 'PRO', 'LEADER'].includes(String(value.plan))
    || value.currency !== 'UAH' || !integer(value.active_client_limit)
    || typeof value.available !== 'boolean'
    || !(value.unavailable_reason === null || typeof value.unavailable_reason === 'string')) return false
  if (value.available && value.unavailable_reason !== null) return false
  if (!value.available && !value.unavailable_reason) return false
  const duration = value.access_duration
  if (value.plan === 'PRO') {
    if (!integer(value.amount_minor, 1) || !object(duration) || duration.unit !== 'calendar_month'
      || !integer(duration.count, 1) || duration.count > 120) return false
  } else if (value.plan === 'START') {
    if (value.amount_minor !== 0 || duration !== null) return false
  } else if (value.amount_minor !== null || duration !== null || value.available) return false
  const window = value.sales_window
  if (window !== null && (!object(window) || !awareDate(window.starts_at) || !awareDate(window.ends_at)
    || window.end_exclusive !== true || Date.parse(window.starts_at) >= Date.parse(window.ends_at))) return false
  const legacy = value.legacy_grants
  return object(legacy) && legacy.policy === 'preserve_existing' && legacy.automatic_conversion === false
    && legacy.automatic_expiry === false && legacy.entitlement_resolution === 'existing_canonical_service'
}

export function parseOfferCatalog(value: unknown): OfferCatalog {
  if (!object(value) || value.schema_version !== 1 || !Array.isArray(value.offers)
    || !['published', 'not_activated'].includes(String(value.status))
    || !(value.reason === null || typeof value.reason === 'string')) throw new Error('Invalid offer catalog')
  // Even an inconsistent inactive payload must never expose draft terms.
  if (value.status === 'not_activated') return { schema_version: 1, status: 'not_activated', reason: value.reason as string | null, offers: [] }
  const identities = new Set<string>()
  for (const offer of value.offers) {
    if (!validOffer(offer)) throw new Error('Invalid published offer')
    const key = `${offer.offer_id}:${offer.version}`
    if (identities.has(key)) throw new Error('Duplicate offer identity')
    identities.add(key)
  }
  return value as unknown as OfferCatalog
}

export async function fetchOfferCatalog(): Promise<OfferCatalog> {
  return parseOfferCatalog(await apiGet<unknown>('/billing/offer-catalog/'))
}

export function formatOfferAmount(amountMinor: number, currency: 'UAH'): string {
  return new Intl.NumberFormat('uk-UA', { style: 'currency', currency, maximumFractionDigits: amountMinor % 100 ? 2 : 0 }).format(amountMinor / 100)
}

export function offerTitle(offer: PricingOffer): string {
  if (offer.plan === 'START') return 'Start'
  if (offer.plan === 'LEADER') return 'Leader'
  if (offer.offer_id === 'pro_new_year') return 'Pro · Січнева пропозиція'
  if (offer.access_duration?.count === 1) return 'Pro · Щомісяця'
  if (offer.access_duration?.count === 12) return 'Pro · Щороку'
  return 'Pro'
}

export function offerDuration(offer: PricingOffer): string {
  const count = offer.access_duration?.count
  if (!count) return offer.plan === 'START' ? 'Без оплати' : 'Нові продажі недоступні'
  const form = count % 10 === 1 && count % 100 !== 11 ? 'місяць' : count % 10 >= 2 && count % 10 <= 4 && !(count % 100 >= 12 && count % 100 <= 14) ? 'місяці' : 'місяців'
  return `За ${count} ${form} доступу`
}

export function annualSaving(offer: PricingOffer, offers: readonly PricingOffer[]): number | null {
  if (offer.plan !== 'PRO' || !offer.available || offer.access_duration?.count !== 12 || offer.sales_window || offer.amount_minor === null) return null
  const monthly = offers.filter((item) => item.plan === 'PRO' && item.available && !item.sales_window
    && item.access_duration?.count === 1 && item.currency === offer.currency && item.active_client_limit === offer.active_client_limit)
  if (monthly.length !== 1 || monthly[0]?.amount_minor === null || monthly[0]?.amount_minor === undefined) return null
  const saving = monthly[0].amount_minor * 12 - offer.amount_minor
  return Number.isSafeInteger(saving) && saving > 0 ? saving : null
}

export function offerWindow(offer: PricingOffer): string | null {
  if (!offer.sales_window) return null
  const format = new Intl.DateTimeFormat('uk-UA', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Kyiv' })
  return `Період оформлення: з ${format.format(new Date(offer.sales_window.starts_at))} до ${format.format(new Date(offer.sales_window.ends_at))} (за Києвом).`
}
