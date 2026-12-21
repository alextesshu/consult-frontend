import { readFileSync } from 'node:fs'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const legacy = readFileSync('src/views/SlotsView.vue', 'utf8')
const legacyCss = legacy.slice(legacy.indexOf('<style scoped>') + 14, legacy.indexOf('</style>'))
const calendarCss = readFileSync('src/styles/calendarV2.css', 'utf8')

describe('confirmed session paint without geometry changes', () => {
  it.each([{ name: 'legacy', css: legacyCss }, { name: 'Calendar 3a', css: calendarCss }])('uses existing tokens and only paint properties in $name', ({ css }) => {
    const rules: Record<string, string>[] = []
    postcss.parse(css).walkRules(rule => {
      if (!rule.selector.includes('--confirmed') && !rule.selector.includes('--status-confirmed')) return
      const values: Record<string, string> = {}
      rule.walkDecls(d => { values[d.prop] = d.value })
      expect(Object.keys(values).every(key => ['background', 'border-color', 'color', 'box-shadow'].includes(key))).toBe(true)
      rules.push(values)
    })
    expect(rules).toContainEqual({ background: 'var(--pc-info-soft)', 'border-color': 'var(--pc-info-border)', color: 'var(--pc-navy-900)', 'box-shadow': 'inset 3px 0 0 var(--pc-info)' })
    expect(rules).toContainEqual({ 'border-color': 'var(--pc-info)' })
  })

  it('excludes muted events and keeps attention styles later in the cascade', () => {
    expect(calendarCss).toContain('--status-confirmed:where(:not(.is-muted))')
    expect(calendarCss.indexOf('.pc2-cal-event.is-reschedule {')).toBeGreaterThan(calendarCss.indexOf('--status-confirmed:'))
    expect(calendarCss.indexOf('.pc2-cal-event.is-missing-link {')).toBeGreaterThan(calendarCss.indexOf('--status-confirmed:'))
    expect(calendarCss).toContain('.pc2-cal-event:focus-visible')
    expect(legacyCss).toContain('.calendar-slot--selected')
  })

  it.each(['src/style.css', 'src/styles/tokens-v2.css'])('keeps navy text above AA even with past-event opacity in %s', file => {
    const tokens = readFileSync(file, 'utf8')
    const hex = (name: string) => tokens.match(new RegExp(`${name}:\\s*(#[0-9a-f]{6})`, 'i'))![1]!
    const rgb = (value: string) => [1, 3, 5].map(at => parseInt(value.slice(at, at + 2), 16))
    const composite = (color: number[]) => color.map(c => .85 * c + .15 * 255)
    const luminance = (color: number[]) => color.map(c => c / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i]!, 0)
    const text = luminance(composite(rgb(hex('--pc-navy-900'))))
    const background = luminance(composite(rgb(hex('--pc-info-soft'))))
    expect((background + .05) / (text + .05)).toBeGreaterThanOrEqual(4.5)
  })
})
