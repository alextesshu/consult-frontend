import { render, screen, waitFor } from '@testing-library/vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import TourView from './TourView.vue'
import { apiGet } from '../lib/api'

vi.mock('../lib/api', () => ({ apiGet: vi.fn() }))
vi.mock('../stores/auth', () => ({ useAuthStore: () => ({ accessToken: null, me: null, user: null }) }))
const getPolicy = vi.mocked(apiGet)

beforeEach(() => {
  vi.resetAllMocks()
  vi.stubGlobal('IntersectionObserver', class { observe() {} unobserve() {} disconnect() {} })
})

describe('Tour extra-slot advertising', () => {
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
