const messages: Record<string, string> = {
  EXTERNAL_SESSION_ENDED:
    'Час цієї сесії вже минув. Для нової консультації створіть нову сесію без реєстрації.',
  EXTERNAL_SESSION_GUEST_IMMUTABLE:
    'Ім’я та ел. пошту клієнта цієї сесії змінити не можна. Для іншого клієнта створіть нову сесію без реєстрації.',
  CLIENT_HAS_OPEN_SESSIONS:
    'У клієнта є заплановані або підтверджені сесії, які ще не завершилися. Завершити роботу з клієнтом можна після їх завершення або скасування.',
  CLIENT_RECORD_ARCHIVED:
    'Картку клієнта архівовано. Відновіть її перед цією дією.',
  CLIENT_RELATION_ARCHIVED:
    'Ця дія недоступна: роботу з клієнтом завершено або доступ заблоковано. Перевірте стан клієнта.',
}

export function getQuotaIntegrityErrorMessage(err: unknown): string | null {
  const response = (err as { response?: { status?: number; data?: unknown } } | null)?.response
  if (response?.status === 401) return null
  const data = response?.data
  if (!data || typeof data !== 'object' || !('code' in data)) return null
  return typeof data.code === 'string' && Object.prototype.hasOwnProperty.call(messages, data.code)
    ? messages[data.code] ?? null
    : null
}
