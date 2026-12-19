import { fireEvent, render, screen, waitFor } from '@testing-library/vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import PaymentResultView from './PaymentResultView.vue'
import { purchaseStatus, type PurchaseStatus } from '../lib/monobankCheckout'
vi.mock('../lib/monobankCheckout', async (importOriginal) => ({ ...await importOriginal<typeof import('../lib/monobankCheckout')>(), purchaseStatus: vi.fn() }))
beforeEach(() => vi.resetAllMocks())
async function setup(status: PurchaseStatus) {
  vi.mocked(purchaseStatus).mockResolvedValue({ operation_id: 7, status, payment_url: null, offer_id: 'pro_monthly', offer_version: 1, access_ends_at: null })
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:pathMatch(.*)*', component: PaymentResultView }] })
  await router.push('/cabinet/billing/payment?operation=7&status=success'); await router.isReady()
  render(PaymentResultView, { global: { plugins: [router] } })
}
describe('server-authoritative payment result', () => {
  it.each(['PENDING', 'INVOICE', 'CREATING', 'REVIEW', 'FAILED', 'EXPIRED'] as PurchaseStatus[])('does not trust redirect success for %s', async status => {
    await setup(status)
    await waitFor(() => expect(purchaseStatus).toHaveBeenCalledWith('7'))
    expect(await screen.findByRole('button', { name: 'Перевірити стан' })).toBeInTheDocument()
    expect(screen.queryByText('Оплату підтверджено. Доступ PRO надано.')).not.toBeInTheDocument()
  })
  it('shows success only on PAID, with no recurring payment promise', async () => {
    await setup('PAID')
    expect(await screen.findByText('Оплату підтверджено. Доступ PRO надано.')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
  it('allows a bounded manual recheck after network failure without creating payment', async () => {
    await setup('PENDING')
    await waitFor(() => expect(purchaseStatus).toHaveBeenCalledOnce())
    vi.mocked(purchaseStatus).mockRejectedValueOnce(new Error('network'))
    await fireEvent.click(screen.getByRole('button', { name: 'Перевірити стан' }))
    expect(await screen.findByText(/Не вдалося перевірити оплату/)).toBeInTheDocument()
    expect(purchaseStatus).toHaveBeenCalledTimes(2)
  })
})
