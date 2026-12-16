import type { PricingOffer } from './offerCatalog'

type OfferKind = 'start' | 'monthly' | 'yearly' | 'promo'
const ids: Record<OfferKind, string> = { start: 'start', monthly: 'pro_monthly', yearly: 'pro_yearly', promo: 'pro_new_year' }

export function selectPricingOffer(offers: readonly PricingOffer[], kind: OfferKind): PricingOffer | null {
  const candidates = offers.filter((offer) => offer.offer_id === ids[kind]
    && offer.plan === (kind === 'start' ? 'START' : 'PRO')
    && (kind !== 'monthly' || offer.access_duration?.count === 1)
    && (kind !== 'yearly' || offer.access_duration?.count === 12))
  const available = candidates.filter((offer) => offer.available)
  if (available.length === 1) return available[0]!
  // Never choose an arbitrary version or use the browser clock to resolve one.
  return available.length === 0 && candidates.length === 1 ? candidates[0]! : null
}

export function calendarDuration(offer: PricingOffer): string {
  const n = offer.access_duration?.count
  if (!n) return 'Без оплати'
  const form = n % 10 === 1 && n % 100 !== 11 ? 'календарний місяць'
    : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? 'календарні місяці' : 'календарних місяців'
  return `${n} ${form}`
}

export function activeClientLimit(offer: PricingOffer): string {
  const n = offer.active_client_limit
  const form = n % 10 === 1 && n % 100 !== 11 ? 'активний клієнт'
    : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? 'активні клієнти' : 'активних клієнтів'
  return `${n} ${form}`
}

export function savingAgainstMonthly(offer: PricingOffer | null, monthly: PricingOffer | null): number | null {
  if (!offer || !monthly || !monthly.available || monthly.sales_window || monthly.plan !== 'PRO' || offer.plan !== 'PRO'
    || monthly.access_duration?.count !== 1 || !offer.access_duration || offer.currency !== monthly.currency
    || offer.active_client_limit !== monthly.active_client_limit || offer.amount_minor === null || monthly.amount_minor === null) return null
  const comparison = monthly.amount_minor * offer.access_duration.count
  const saving = comparison - offer.amount_minor
  return Number.isSafeInteger(comparison) && Number.isSafeInteger(saving) && saving > 0 ? saving : null
}

export function salesDateRange(offer: PricingOffer): string | null {
  if (!offer.sales_window) return null
  const start = new Date(offer.sales_window.starts_at)
  // Display the last included calendar date of the API's exclusive end boundary.
  const end = new Date(Date.parse(offer.sales_window.ends_at) - 1)
  const formatter = new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Kyiv' })
  const parts = (date: Date) => Object.fromEntries(formatter.formatToParts(date).map((p) => [p.type, p.value]))
  const a = parts(start), b = parts(end)
  if (a.month === b.month && a.year === b.year) {
    return a.day === b.day ? `Оформлення ${a.day} ${a.month} ${a.year} року.`
      : `Оформлення з ${a.day} до ${b.day} ${a.month} ${a.year} року.`
  }
  return `Оформлення: ${formatter.format(start)} — ${formatter.format(end)}.`
}
