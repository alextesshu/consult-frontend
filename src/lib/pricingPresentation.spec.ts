import { afterEach, describe, expect, it, vi } from 'vitest'
import { publishedCatalog } from '../test/offerCatalogFixture'
import { activeClientLimit, calendarDuration, salesDateRange, savingAgainstMonthly, selectPricingOffer } from './pricingPresentation'

afterEach(() => vi.useRealTimers())

describe('catalog pricing presentation', () => {
  it('derives annual and promo savings from API minor units and calendar months', () => {
    const { offers } = publishedCatalog()
    expect(savingAgainstMonthly(offers[2]!, offers[1]!)).toBe(98000)
    expect(savingAgainstMonthly(offers[3]!, offers[1]!)).toBe(95000)
    offers[1]!.amount_minor = 51000
    offers[2]!.amount_minor = 500000
    offers[3]!.amount_minor = 210000
    expect(savingAgainstMonthly(offers[2]!, offers[1]!)).toBe(112000)
    expect(savingAgainstMonthly(offers[3]!, offers[1]!)).toBe(96000)
  })
  it.each(['missing', 'unavailable', 'quota', 'overflow', 'sales-window', 'no-saving'] as const)('avoids unsupported savings comparisons: %s', (change) => {
    const { offers } = publishedCatalog(), monthly = offers[1]!, yearly = offers[2]!
    if (change === 'missing') return expect(savingAgainstMonthly(yearly, null)).toBeNull()
    if (change === 'unavailable') monthly.available = false
    if (change === 'quota') monthly.active_client_limit = 30
    if (change === 'overflow') monthly.amount_minor = Number.MAX_SAFE_INTEGER
    if (change === 'sales-window') monthly.sales_window = offers[3]!.sales_window
    if (change === 'no-saving') yearly.amount_minor = 600000
    expect(savingAgainstMonthly(yearly, monthly)).toBeNull()
  })
  it('selects the unique backend-available version, never array order or browser time', () => {
    const { offers } = publishedCatalog(), old = { ...offers[1]!, available: false, unavailable_reason: 'EXPIRED' }
    const current = { ...offers[1]!, version: 2, amount_minor: 55000 }
    expect(selectPricingOffer([old, current], 'monthly')).toEqual(current)
    vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime('2040-01-01T00:00:00Z')
    expect(selectPricingOffer(offers, 'promo')?.available).toBe(true)
    offers[3]!.available = false
    expect(selectPricingOffer(offers, 'promo')?.available).toBe(false)
  })
  it('fails closed for ambiguous versions and unsupported regular duration', () => {
    const { offers } = publishedCatalog(), a = offers[1]!, b = { ...offers[1]!, version: 2 }
    expect(selectPricingOffer([a, b], 'monthly')).toBeNull()
    expect(selectPricingOffer([{ ...a, available: false }, { ...b, available: false }], 'monthly')).toBeNull()
    expect(selectPricingOffer([{ ...a, access_duration: { unit: 'calendar_month', count: 2 } }], 'monthly')).toBeNull()
    expect(selectPricingOffer([offers[4]!], 'start')).toBeNull()
  })
  it('displays the January window in Kyiv with an inclusive last date, without timestamps', () => {
    const promo = publishedCatalog().offers[3]!
    expect(salesDateRange(promo)).toBe('Оформлення з 1 до 31 січня 2027 року.')
    expect(salesDateRange({ ...promo, sales_window: null })).toBeNull()
    promo.sales_window = { starts_at: '2027-01-01T08:00:00Z', ends_at: '2027-01-01T12:00:00Z', end_exclusive: true }
    expect(salesDateRange(promo)).toBe('Оформлення 1 січня 2027 року.')
  })
  it('formats calendar duration and the actual published client limit', () => {
    const { offers } = publishedCatalog()
    expect(calendarDuration(offers[1]!)).toBe('1 календарний місяць')
    expect(calendarDuration(offers[2]!)).toBe('12 календарних місяців')
    expect(calendarDuration(offers[3]!)).toBe('6 календарних місяців')
    expect(activeClientLimit(offers[0]!)).toBe('3 активні клієнти')
    expect(activeClientLimit({ ...offers[1]!, active_client_limit: 21 })).toBe('21 активний клієнт')
  })
})
