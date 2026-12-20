import { readFileSync } from 'node:fs'
import { render, screen } from '@testing-library/vue'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'
import CalendarSessionLabel from './CalendarSessionLabel.vue'

describe('CalendarSessionLabel', () => {
  it.each(['Синтетичний клієнт Onboarding', 'Олександра-Марія Константинопольська', 'Дужедовгеімябезпробілів'])('retains the full %s name alongside compact and full time', name => {
    const { container } = render(CalendarSessionLabel, { props: { startTime: '21:40', timeRange: '21:40–21:55', name, status: 'Завершено' } })
    expect(container.querySelector('.calendar-session-label__name')).toHaveTextContent(name)
    expect(screen.getByText('21:40')).toBeInTheDocument()
    expect(screen.getByText('21:40–21:55')).toBeInTheDocument()
  })

  it('allocates only complete rows within each actual container-height threshold', () => {
    // jsdom cannot lay out container queries. Check the row budget here;
    // real component screenshots are a separate browser acceptance gate.
    const source = readFileSync('src/components/CalendarSessionLabel.vue', 'utf8')
    const css = postcss.parse(source.slice(source.indexOf('<style scoped>') + 14, source.indexOf('</style>')))
    const nameRules: string[] = []
    css.walkRules(rule => {
      if (rule.selector === '.calendar-session-label__name') {
        rule.walkDecls('display', declaration => { nameRules.push(declaration.value) })
      }
    })
    expect(nameRules).not.toContain('none')
    css.walkAtRules('container', query => {
      if (!query.params.includes('min-height')) return
      const threshold = Number(query.params.match(/min-height: (\d+)px/)?.[1])
      let rows: number[] = []
      query.walkDecls('grid-template-rows', declaration => { rows = declaration.value.split(' ').map(value => parseFloat(value)) })
      expect(rows.length).toBeGreaterThanOrEqual(2)
      expect(rows.reduce((sum, row) => sum + row, 2)).toBeLessThanOrEqual(threshold)
    })
  })
})
