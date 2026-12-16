
import { ref } from 'vue'

import { publishedCatalog } from '../test/offerCatalogFixture'
import type { PricingOffer } from '../lib/offerCatalog'
const offerState = { hasPublishedOffers: ref(false), publishedOffers: ref<PricingOffer[]>([]) }
vi.mock('../composables/useOfferCatalog', () => ({ useOfferCatalog: () => offerState }))
import { fireEvent, render, screen, waitFor } from '@testing-library/vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import TourView from './TourView.vue'
import { apiGet } from '../lib/api'

vi.mock('../lib/api', () => ({ apiGet: vi.fn() }))
vi.mock('../stores/auth', () => ({ useAuthStore: () => ({ accessToken: null, me: null, user: null }) }))
const getPolicy = vi.mocked(apiGet)

beforeEach(() => {
  offerState.hasPublishedOffers.value = false
  offerState.publishedOffers.value = []
  vi.resetAllMocks()
  vi.stubGlobal('IntersectionObserver', class { observe() {} unobserve() {} disconnect() {} })
})

describe('Tour extra-slot advertising', () => {
  it('replaces legacy marketing cards only when the server publishes offers', async () => {
    offerState.hasPublishedOffers.value = true
    offerState.publishedOffers.value = publishedCatalog().offers
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:pathMatch(.*)*', component: { template: '<div />' } }] })
    const { container } = render(TourView, { global: { plugins: [router] } })
    expect(screen.getByTestId('published-offers')).toHaveTextContent(/490\s*(?:₴|грн)/)
    expect(container.querySelectorAll('.offer-card')).toHaveLength(2)
    await fireEvent.click(screen.getByRole('button', { name: 'Рік' }))
    expect(screen.getByTestId('published-offers')).toHaveTextContent(/Економія 980/)
    expect(screen.getByTestId('published-offers')).toHaveTextContent(/Економія 950/)
    expect(screen.getByTestId('published-offers')).not.toHaveTextContent('Leader')
    expect(container.querySelector('.tour-pricing__grid')).toBeNull()
  })

  it.each([true, false])('shows price and expansion offers only when backend sales_open=%s', async (salesOpen) => {
    getPolicy.mockResolvedValue({ sales_open: salesOpen, reason: salesOpen ? null : 'EXTRA_CLIENT_SLOT_SALES_CLOSED', closes_at: null, evaluated_at: '2026-12-12T00:00:00Z' })
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:pathMatch(.*)*', component: { template: '<div />' } }] })
    const { container } = render(TourView, { global: { plugins: [router] } })
    await waitFor(() => expect(getPolicy).toHaveBeenCalledWith('/billing/extra-client-slot-sales/'))
    if (salesOpen) {
      expect(await screen.findAllByText('+1 активний клієнт — 200 грн/міс')).toHaveLength(2)
      expect(screen.getByText('Можна розширити ліміт до 6 клієнтів')).toBeInTheDocument()
    } else {
      expect(container).not.toHaveTextContent('200 грн')
      expect(container).not.toHaveTextContent('Можна розширити ліміт')
    }
    expect(screen.getByText('3 активні клієнти включено')).toBeInTheDocument()
    expect(screen.getByText('20 активних клієнтів включено')).toBeInTheDocument()
  })
})
