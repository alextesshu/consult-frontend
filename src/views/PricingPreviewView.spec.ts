import { render, screen } from '@testing-library/vue'
import { afterEach, describe, expect, it } from 'vitest'
import PricingPreviewView from './PricingPreviewView.vue'
import { applyUiVersion } from '../lib/uiVersion'

afterEach(() => applyUiVersion('v1'))

describe('staging pricing preview', () => {
  it.each(['v1', 'v2'] as const)('reuses five informational cards and labels synthetic terms in %s', (ui) => {
    applyUiVersion(ui)
    const { container } = render(PricingPreviewView)
    expect(screen.getByRole('heading', { level: 1, name: 'Тарифи 2027' })).toBeInTheDocument()
    expect(container).toHaveTextContent('Тестовий перегляд · Staging')
    expect(container).toHaveTextContent('не є пропозицією до оплати')
    expect(container).toHaveTextContent('Продаж нових тарифів не активований')
    expect(container.querySelectorAll('.offer-card')).toHaveLength(5)
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(5)
    expect(container).toHaveTextContent(/490\s*(грн|₴)/)
    expect(container).toHaveTextContent(/4\s*900\s*(грн|₴)/)
    expect(container).toHaveTextContent(/1\s*990\s*(грн|₴)/)
    expect(container).toHaveTextContent('Ліміт активних клієнтів: 3')
    expect(container).toHaveTextContent('За 6 місяців доступу')
    expect(container).toHaveTextContent('Нові продажі недоступні')
    expect(container.querySelectorAll('button, a, form, input')).toHaveLength(0)
  })
})
