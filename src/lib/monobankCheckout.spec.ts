import { beforeEach, describe, expect, it, vi } from 'vitest'
import { checkoutCapability, createCheckout, purchaseStatus, safePaymentUrl, checkoutError } from './monobankCheckout'
import { apiGet, apiPost } from './api'
vi.mock('./api', () => ({ apiGet: vi.fn(), apiPost: vi.fn() }))
beforeEach(() => vi.resetAllMocks())
describe('monobank checkout contract', () => {
  it('fails closed for disabled, missing, malformed or unavailable capability', async () => {
    for (const value of [{ checkout_enabled: false }, {}, { checkout_enabled: 'true' }]) {
      vi.mocked(apiGet).mockResolvedValue(value)
      expect(await checkoutCapability()).toBe(false)
    }
    vi.mocked(apiGet).mockRejectedValue({ response: { status: 429 } })
    expect(await checkoutCapability()).toBe(false)
  })
  it('sends only exact offer identity and a stable key, never money or owner', async () => {
    await createCheckout('pro_yearly', 1, 'key')
    expect(apiPost).toHaveBeenCalledWith('/billing/monobank/checkout/', { offer_id: 'pro_yearly', offer_version: 1, idempotency_key: 'key' })
  })
  it('accepts only the provider payment origin and validates operation ids', async () => {
    expect(safePaymentUrl('https://pay.mbnk.biz/invoice_1')).toBe(true)
    for (const url of ['javascript:alert(1)', 'http://pay.mbnk.biz/a', 'https://pay.mbnk.biz.evil.test/a', 'https://user@pay.mbnk.biz/a', 'https://pay.mbnk.biz/', null]) expect(safePaymentUrl(url)).toBe(false)
    await expect(purchaseStatus('../1')).rejects.toThrow()
    expect(apiGet).not.toHaveBeenCalled()
    await purchaseStatus('12')
    expect(apiGet).toHaveBeenCalledWith('/billing/monobank/operations/12/')
  })
  it('localizes structured errors without leaking provider text', () => {
    expect(checkoutError({ response: { data: { code: 'PROMO_ALREADY_USED' } } })).toContain('вже скористалися')
    expect(checkoutError({ response: { data: { code: 'CHECKOUT_DISABLED' } } })).toContain('недоступне')
    expect(checkoutError(new Error('secret provider diagnostics'))).not.toContain('secret')
  })
})
