import { describe, expect, it } from 'vitest'
import { getApiErrorMessage as apiMessage } from './api'
import { getApiErrorMessage as legacyMessage } from './errors'
import { getQuotaIntegrityErrorMessage } from './quotaIntegrityErrors'

const cases = [
  ['EXTERNAL_SESSION_ENDED', 'Час цієї сесії вже минув. Для нової консультації створіть нову сесію без реєстрації.'],
  ['EXTERNAL_SESSION_GUEST_IMMUTABLE', 'Ім’я та ел. пошту клієнта цієї сесії змінити не можна. Для іншого клієнта створіть нову сесію без реєстрації.'],
  ['CLIENT_HAS_OPEN_SESSIONS', 'У клієнта є заплановані або підтверджені сесії, які ще не завершилися. Завершити роботу з клієнтом можна після їх завершення або скасування.'],
  ['CLIENT_RECORD_ARCHIVED', 'Картку клієнта архівовано. Відновіть її перед цією дією.'],
  ['CLIENT_RELATION_ARCHIVED', 'Ця дія недоступна: роботу з клієнтом завершено або доступ заблоковано. Перевірте стан клієнта.'],
] as const

describe.each([['api', apiMessage], ['legacy', legacyMessage]] as const)('%s quota errors', (_name, message) => {
  it.each(cases)('localizes %s before backend detail', (code, expected) => {
    expect(message({ response: { status: 400, data: { code, detail: 'Changed server wording.' } } }, 'fallback')).toBe(expected)
    expect(message({ response: { status: 403, data: { code } } }, 'fallback')).toBe(expected)
  })

  it('preserves unknown-code detail and network/fallback behavior', () => {
    expect(message({ response: { data: { code: 'OTHER', detail: 'Existing error.' } } }, 'fallback')).toBe('Existing error.')
    expect(message(new Error('Network error'), 'fallback')).toBe('Network error')
    expect(message(null, 'fallback')).toBe('fallback')
  })
})

describe('quota error boundary', () => {
  it.each([null, undefined, {}, { response: { data: null } }, { response: { data: '<html>bad</html>' } }, { response: { data: { code: 42 } } }, { response: { data: { code: ['CLIENT_HAS_OPEN_SESSIONS'] } } }, { response: { data: { code: 'constructor' } } }])('ignores malformed/unrecognized payload: %j', (error) => {
    expect(getQuotaIntegrityErrorMessage(error)).toBeNull()
  })

  it('does not override authentication failure handling', () => {
    const error = { response: { status: 401, data: { code: 'CLIENT_HAS_OPEN_SESSIONS', detail: 'Unauthorized' } } }
    expect(getQuotaIntegrityErrorMessage(error)).toBeNull()
    expect(legacyMessage(error, 'fallback')).not.toContain('заплановані')
    expect(apiMessage(error, 'fallback')).toBe('Unauthorized')
  })
})
