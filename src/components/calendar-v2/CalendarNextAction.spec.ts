import { readFileSync } from 'node:fs'
import { render, screen } from '@testing-library/vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'
import CalendarNextAction from './CalendarNextAction.vue'
import type { NextActionCard } from '../../lib/calendarActions'

const name = 'Олександра-Марія Константинопольська-Григоренко'
describe('nearest session complete heading', () => {
  it.each([
    [21, true, 'сьогодні 09:00'],
    [22, false, 'завтра 09:00'],
    [26, false, 'Сб, 26 грудня · 09:00'],
  ] as const)('keeps the complete date/time, name, status and session link for day %s', async (day, today, when) => {
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:pathMatch(.*)*', component: { template: '<div />' } }] })
    await router.push('/cabinet/sessions')
    const card: NextActionCard = { kind: 'session', today, when: Date.UTC(2026, 11, day, 7), session: { id: 92, status: 'CONFIRMED', slot_start_at: null, slot_end_at: null, client_display_name: name, session_format: 'online' } }
    const { container } = render(CalendarNextAction, { props: { card, now: Date.UTC(2026, 11, 21, 6), timeZone: 'Europe/Kyiv' }, global: { plugins: [router] } })
    expect(container.querySelector('.pc2-cal-next')).toHaveClass('is-session')
    expect(container).toHaveTextContent(when)
    expect(container).toHaveTextContent(name)
    expect(container).toHaveTextContent('Підтверджено · Онлайн')
    expect(screen.getByRole('link', { name: 'Відкрити сесію →' })).toHaveAttribute('href', '/cabinet/sessions/92')
    expect(screen.getByRole('heading')).toHaveTextContent(today ? name : `Найближча — ${when}`)
  })

  it('lets session headings wrap across both columns without the CTA spanning their row', () => {
    const css = postcss.parse(readFileSync('src/styles/calendarV2.css', 'utf8'))
    const declarations = (suffix: string) => {
      const result: Record<string, string> = {}
      css.walkRules(rule => {
        if (!rule.selectors.includes(`html[data-ui="v2"] .pc2-cal-next.is-session .pc2-cal-next__${suffix}`)) return
        rule.walkDecls(d => { result[d.prop] = d.value })
      })
      return result
    }
    expect(declarations('who')).toMatchObject({ 'grid-column': '1 / -1', 'white-space': 'normal', 'overflow': 'visible', 'text-overflow': 'clip', 'overflow-wrap': 'anywhere' })
    expect(declarations('meta')['grid-column']).toBe('1 / -1')
    expect(declarations('btn')['grid-row']).toBe('auto')
    let narrowCta = false
    css.walkAtRules('container', query => {
      if (query.params === 'calendar-next (max-width: 520px)') {
        query.walkRules(rule => { if (rule.selector.endsWith('__btn')) narrowCta = true })
      }
    })
    expect(narrowCta).toBe(true)
  })
})
