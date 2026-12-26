import { fireEvent, render, screen } from '@testing-library/vue'
import { afterEach, describe, expect, it } from 'vitest'
import PricingPreviewView from './PricingPreviewView.vue'
import { applyUiVersion } from '../lib/uiVersion'

afterEach(() => applyUiVersion('v1'))

describe('staging pricing preview', () => {
  it.each(['v1', 'v2'] as const)('embeds the same responsive cards as unavailable informational terms in %s', async ui => {
    applyUiVersion(ui)
    const { container } = render(PricingPreviewView, { props: { embedded: true } })
    expect(screen.getByRole('heading', { level: 2, name: 'Тарифи 2027' })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(3)
    expect(container.querySelector('.pricing-preview--embedded')).not.toBeNull()
    expect(container.querySelectorAll('.offer-card')).toHaveLength(2)
    expect(container).toHaveTextContent('Пропозиція наразі недоступна')
    expect(container).toHaveTextContent('Акція наразі недоступна')
    expect(container).toHaveTextContent('лише після окремої погодженої активації')
    expect(container.querySelectorAll('a,form,input')).toHaveLength(0)
    expect(screen.getAllByRole('button')).toHaveLength(2)
    await fireEvent.click(screen.getByRole('button', { name: 'Рік' }))
    expect(container).toHaveTextContent(/4\s*900\s*(?:₴|грн)/)
  })

  it.each(['v1', 'v2'] as const)('shares the two-card composition and explicitly labels preview-only promo terms in %s', async (ui) => {
    applyUiVersion(ui)
    const { container } = render(PricingPreviewView)
    expect(screen.getByRole('heading', { level: 1, name: 'Тарифи 2027' })).toBeInTheDocument()
    expect(container).toHaveTextContent('Тестовий перегляд · Staging')
    expect(container).toHaveTextContent('не є пропозицією до оплати')
    expect(container).toHaveTextContent('Продаж нових тарифів не активований')
    expect(container.querySelectorAll('.offer-card')).toHaveLength(2)
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(3)
    expect(container).toHaveTextContent(/490\s*(грн|₴)/)
    expect(container).toHaveTextContent(/1\s*990\s*(грн|₴)/)
    expect(container).toHaveTextContent('3 активні клієнти')
    expect(container).toHaveTextContent('6 календарних місяців PRO')
    expect(container).toHaveTextContent('Тестові умови промо:')
    expect(container).toHaveTextContent('Без автоматичного продовження.')
    expect(container).toHaveTextContent('Один раз на спеціаліста.')
    expect(container).not.toHaveTextContent('Leader')
    expect(container.querySelectorAll('a,form,input')).toHaveLength(0)
    expect(screen.getAllByRole('button')).toHaveLength(2)
    await fireEvent.click(screen.getByRole('button', { name: 'Рік' }))
    expect(container).toHaveTextContent(/4\s*900\s*(грн|₴)/)
    expect(container).toHaveTextContent(/Економія 980/)
    expect(container).toHaveTextContent(/Економія 950/)
  })
})
