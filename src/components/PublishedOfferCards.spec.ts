import { render, screen } from '@testing-library/vue'
import { describe, expect, it } from 'vitest'
import PublishedOfferCards from './PublishedOfferCards.vue'
import { publishedCatalog } from '../test/offerCatalogFixture'

describe('informational offer cards', () => {
  it('shows API prices, durations, quotas, savings and approved window without checkout', () => {
    const { container } = render(PublishedOfferCards, { props: { offers: publishedCatalog().offers } })
    expect(screen.getByText(/490\s*(?:₴|грн)/)).toBeInTheDocument()
    expect(screen.getByText(/4\s*900\s*(?:₴|грн)/)).toBeInTheDocument()
    expect(screen.getByText(/1\s*990\s*(?:₴|грн)/)).toBeInTheDocument()
    expect(screen.getByText(/Економія 980/)).toBeInTheDocument()
    expect(screen.getByText('За 6 місяців доступу')).toBeInTheDocument()
    expect(screen.getByText(/Період оформлення/)).toBeInTheDocument()
    expect(screen.getAllByText('Ліміт активних клієнтів: 20')).toHaveLength(3)
    expect(container.querySelectorAll('button, a')).toHaveLength(0)
    expect(container.textContent).not.toMatch(/автоматичн|продовжен|знижка/i)
  })
  it('keeps unavailable offers informational and supports page heading hierarchy', () => {
    const offers = publishedCatalog().offers
    offers[1]!.available = false
    offers[1]!.unavailable_reason = 'SALES_WINDOW_NOT_STARTED'
    const { container } = render(PublishedOfferCards, { props: { offers, headingLevel: 2 } })
    expect(screen.getByText('Зараз недоступна')).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(5)
    expect(container.querySelectorAll('a,button')).toHaveLength(0)
    expect(container.textContent).not.toContain('Економія')
  })
})
