import { fireEvent, render, screen, within } from '@testing-library/vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import PublishedOfferCards from './PublishedOfferCards.vue'
import { publishedCatalog } from '../test/offerCatalogFixture'
import { apiGet } from '../lib/api'

vi.mock('../lib/api', () => ({ apiGet: vi.fn() }))
beforeEach(() => vi.clearAllMocks())

function setup() {
  return render(PublishedOfferCards, { props: { offers: publishedCatalog().offers } })
}

describe('published pricing composition', () => {
  it('shows START and one PRO card, with promo as a separate banner and no Leader sales', () => {
    const { container } = setup()
    expect(container.querySelectorAll('.offer-card')).toHaveLength(2)
    expect(screen.getByRole('article', { name: 'START' })).toHaveTextContent('3 активні клієнти')
    expect(screen.getByRole('article', { name: 'PRO' })).toHaveTextContent('20 активних клієнтів')
    expect(screen.getByRole('complementary', { name: 'Новорічна пропозиція PRO' })).toHaveTextContent('6 календарних місяців PRO')
    expect(screen.queryByRole('heading', { name: /Leader/i })).not.toBeInTheDocument()
    expect(screen.queryByText('Доступна')).not.toBeInTheDocument()
  })

  it('switches month/year using API prices and computes 980 UAH annual savings', async () => {
    setup()
    const pro = within(screen.getByRole('article', { name: 'PRO' }))
    expect(pro.getByText(/490\s*(?:грн|₴)/)).toBeInTheDocument()
    expect(pro.getByText('За 1 календарний місяць')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Місяць' })).toHaveAttribute('aria-pressed', 'true')
    await fireEvent.click(screen.getByRole('button', { name: 'Рік' }))
    expect(pro.getByText(/4\s*900\s*(?:грн|₴)/)).toBeInTheDocument()
    expect(pro.getByText('За 12 календарних місяців')).toBeInTheDocument()
    expect(pro.getByText(/Економія 980/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Рік' })).toHaveAttribute('aria-pressed', 'true')
    await fireEvent.click(screen.getByRole('button', { name: 'Місяць' }))
    expect(pro.queryByText(/Економія 980/)).not.toBeInTheDocument()
    expect(apiGet).not.toHaveBeenCalled()
  })

  it('uses the published promo price, savings and friendly API window without unconfirmed terms', () => {
    const { container } = setup()
    const promo = screen.getByRole('complementary', { name: 'Новорічна пропозиція PRO' })
    expect(promo).toHaveTextContent(/1\s*990\s*(?:грн|₴)/)
    expect(promo).toHaveTextContent(/Економія 950/)
    expect(promo).toHaveTextContent('Оформлення з 1 до 31 січня 2027 року.')
    expect(promo).not.toHaveTextContent(/00:00|UTC|T22:/)
    expect(container).not.toHaveTextContent(/автоматичного продовження|Один раз на спеціаліста/)
    expect(container.querySelectorAll('a,form,input')).toHaveLength(0)
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Місяць', 'Рік'])
  })

  it('hides promo when its row is not published', () => {
    render(PublishedOfferCards, { props: { offers: publishedCatalog().offers.filter((o) => o.offer_id !== 'pro_new_year') } })
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument()
  })

  it('honors unavailable backend flags for both regular and promo offers', async () => {
    const offers = publishedCatalog().offers
    offers[2]!.available = false
    offers[3]!.available = false
    render(PublishedOfferCards, { props: { offers, headingLevel: 2 } })
    expect(screen.getByText('Акція наразі недоступна')).toBeInTheDocument()
    await fireEvent.click(screen.getByRole('button', { name: 'Рік' }))
    expect(screen.getByText('Пропозиція наразі недоступна')).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(3)
  })

  it('updates prices, quota and savings from changed API values, without a hardcoded price fallback', async () => {
    const offers = publishedCatalog().offers
    offers[1]!.amount_minor = 51000
    offers[2]!.amount_minor = 500000
    offers[3]!.amount_minor = 210000
    for (const o of offers.filter((o) => o.plan === 'PRO')) o.active_client_limit = 24
    render(PublishedOfferCards, { props: { offers } })
    expect(screen.getByRole('article', { name: 'PRO' })).toHaveTextContent(/510\s*(?:грн|₴)/)
    expect(screen.getByRole('article', { name: 'PRO' })).toHaveTextContent('24 активні клієнти')
    expect(screen.getByRole('complementary')).toHaveTextContent(/Економія 960/)
    await fireEvent.click(screen.getByRole('button', { name: 'Рік' }))
    expect(screen.getByRole('article', { name: 'PRO' })).toHaveTextContent(/Економія 1\s*120/)
  })

  it('supports a yearly-only publication without inventing a monthly offer or savings', () => {
    render(PublishedOfferCards, { props: { offers: publishedCatalog().offers.filter((o) => o.offer_id === 'pro_yearly') } })
    expect(screen.getByRole('article', { name: 'PRO' })).toHaveTextContent('За 12 календарних місяців')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.queryByText(/Економія/)).not.toBeInTheDocument()
    expect(screen.queryByRole('article', { name: 'START' })).not.toBeInTheDocument()
  })

  it('does not market a Leader-only publication', () => {
    const { container } = render(PublishedOfferCards, { props: { offers: publishedCatalog().offers.filter((o) => o.plan === 'LEADER') } })
    expect(container.querySelectorAll('.offer-card')).toHaveLength(0)
    expect(container).not.toHaveTextContent('Leader')
    expect(container).toHaveTextContent('Нові пропозиції наразі недоступні.')
  })
})
