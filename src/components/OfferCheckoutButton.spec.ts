import { fireEvent, render, screen, waitFor, within } from '@testing-library/vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import OfferCheckoutButton from './OfferCheckoutButton.vue'
import PublishedOfferCards from './PublishedOfferCards.vue'
import { checkoutCapability, createCheckout, navigateCheckout } from '../lib/monobankCheckout'
import { publishedCatalog } from '../test/offerCatalogFixture'
vi.mock('../lib/monobankCheckout', async (importOriginal) => ({ ...await importOriginal<typeof import('../lib/monobankCheckout')>(), checkoutCapability: vi.fn(), createCheckout: vi.fn(), navigateCheckout: vi.fn() }))
beforeEach(() => { vi.resetAllMocks(); vi.mocked(checkoutCapability).mockResolvedValue(false) })
const offer = () => publishedCatalog().offers[1]!
describe('offer checkout control', () => {
  it('is absent with the default disabled capability and unavailable offers', async () => {
    render(OfferCheckoutButton, { props: { offer: offer() } })
    await waitFor(() => expect(checkoutCapability).toHaveBeenCalled())
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(createCheckout).not.toHaveBeenCalled()
  })
  it('does not sell a backend-unavailable offer even when checkout is enabled', async () => {
    vi.mocked(checkoutCapability).mockResolvedValue(true)
    render(OfferCheckoutButton, { props: { offer: { ...offer(), available: false } } })
    await waitFor(() => expect(checkoutCapability).toHaveBeenCalled())
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
  it('reuses its idempotency key after network errors and follows only a safe invoice URL', async () => {
    vi.mocked(checkoutCapability).mockResolvedValue(true)
    vi.mocked(createCheckout).mockRejectedValueOnce(new Error('timeout')).mockResolvedValueOnce({ operation_id: 7, status: 'INVOICE', payment_url: 'https://pay.mbnk.biz/test', offer_id: 'pro_monthly', offer_version: 1, access_ends_at: null })
    render(OfferCheckoutButton, { props: { offer: offer() } })
    const button = await screen.findByRole('button', { name: 'Обрати PRO' })
    await fireEvent.click(button)
    await screen.findByRole('status')
    await fireEvent.click(button)
    await waitFor(() => expect(navigateCheckout).toHaveBeenCalledWith('https://pay.mbnk.biz/test'))
    expect(vi.mocked(createCheckout).mock.calls[0]![2]).toBe(vi.mocked(createCheckout).mock.calls[1]![2])
  })
  it('routes uncertain creation to server verification instead of creating another invoice', async () => {
    vi.mocked(checkoutCapability).mockResolvedValue(true)
    vi.mocked(createCheckout).mockResolvedValue({ operation_id: 8, status: 'REVIEW', payment_url: null, offer_id: 'pro_monthly', offer_version: 1, access_ends_at: null })
    render(OfferCheckoutButton, { props: { offer: offer() } })
    await fireEvent.click(await screen.findByRole('button', { name: 'Обрати PRO' }))
    await waitFor(() => expect(navigateCheckout).toHaveBeenCalledWith('/cabinet/billing/payment?operation=8'))
  })
})

it('submits the currently selected annual offer from the existing shared cards', async () => {
  vi.mocked(checkoutCapability).mockResolvedValue(true)
  vi.mocked(createCheckout).mockResolvedValue({ operation_id: 8, status: 'REVIEW', payment_url: null, offer_id: 'pro_yearly', offer_version: 1, access_ends_at: null })
  render(PublishedOfferCards, { props: { offers: publishedCatalog().offers, allowCheckout: true } })
  const pro = within(screen.getByRole('article', { name: 'PRO' }))
  await fireEvent.click(pro.getByRole('button', { name: 'Рік' }))
  await fireEvent.click(await pro.findByRole('button', { name: 'Обрати PRO' }))
  await waitFor(() => expect(createCheckout).toHaveBeenCalledWith('pro_yearly', 1, expect.any(String)))
})
