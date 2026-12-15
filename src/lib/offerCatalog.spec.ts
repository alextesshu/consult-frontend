import { describe, expect, it, vi } from 'vitest'
import { apiGet } from './api'
import { annualSaving, fetchOfferCatalog, formatOfferAmount, offerDuration, offerWindow, parseOfferCatalog } from './offerCatalog'
import { inactiveCatalog, publishedCatalog } from '../test/offerCatalogFixture'

vi.mock('./api', () => ({ apiGet: vi.fn() }))

describe('published offer contract', () => {
  it('uses the canonical read-only API and preserves exact versions and minor units', async () => {
    vi.mocked(apiGet).mockResolvedValue(publishedCatalog())
    expect(await fetchOfferCatalog()).toEqual(publishedCatalog())
    expect(apiGet).toHaveBeenCalledWith('/billing/offer-catalog/')
  })
  it('never exposes draft terms in an inactive response, and accepts an empty catalog', () => {
    expect(parseOfferCatalog({ ...inactiveCatalog, offers: publishedCatalog().offers }).offers).toEqual([])
    expect(parseOfferCatalog({ ...publishedCatalog(), offers: [] }).offers).toEqual([])
  })
  it.each([
    { version: 0 }, { amount_minor: -1 }, { amount_minor: 490.5 }, { amount_minor: Number.MAX_SAFE_INTEGER + 1 },
    { currency: 'USD' }, { access_duration: { unit: 'day', count: 30 } },
    { sales_window: { starts_at: '2027-01-01', ends_at: '2027-02-01', end_exclusive: true } },
    { sales_window: { starts_at: '2027-02-01T00:00:00Z', ends_at: '2027-01-01T00:00:00Z', end_exclusive: true } },
    { available: true, unavailable_reason: 'NOT_FOR_SALE' },
  ])('fails closed on invalid published terms: %j', (change) => {
    const catalog = publishedCatalog()
    Object.assign(catalog.offers[1]!, change)
    expect(() => parseOfferCatalog(catalog)).toThrow()
  })
  it('rejects duplicate identities and unknown schemas', () => {
    const catalog = publishedCatalog()
    catalog.offers.push(catalog.offers[0]!)
    expect(() => parseOfferCatalog(catalog)).toThrow('Duplicate')
    expect(() => parseOfferCatalog({ ...inactiveCatalog, schema_version: 2 })).toThrow()
  })
  it('formats API amounts and calendar months without fixed renewal or discount claims', () => {
    const catalog = publishedCatalog()
    expect(formatOfferAmount(49000, 'UAH')).toMatch(/490\s*(?:₴|грн)/)
    expect(formatOfferAmount(12345, 'UAH')).toMatch(/123,45\s*(?:₴|грн)/)
    expect(offerDuration(catalog.offers[3]!)).toBe('За 6 місяців доступу')
    expect(offerWindow(catalog.offers[3]!)).toContain('01.01.27, 00:00')
    expect(offerWindow(catalog.offers[3]!)).toContain('01.02.27, 00:00')
  })
  it('computes savings only against one compatible available monthly offer', () => {
    const { offers } = publishedCatalog()
    expect(annualSaving(offers[2]!, offers)).toBe(98000)
    expect(annualSaving(offers[3]!, offers)).toBeNull()
    expect(annualSaving(offers[2]!, [...offers, { ...offers[1]!, version: 2 }])).toBeNull()
    offers[1]!.active_client_limit = 30
    expect(annualSaving(offers[2]!, offers)).toBeNull()
  })
})
