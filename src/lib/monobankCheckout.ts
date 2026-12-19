import { apiGet, apiPost } from './api'

export type PurchaseStatus = 'PENDING' | 'CREATING' | 'INVOICE' | 'REVIEW' | 'FAILED' | 'EXPIRED' | 'PAID'
export interface PurchaseOperation {
  operation_id: number
  status: PurchaseStatus
  payment_url: string | null
  offer_id: string
  offer_version: number
  access_ends_at: string | null
}
export async function checkoutCapability(): Promise<boolean> {
  try { return (await apiGet<{ checkout_enabled: boolean }>('/billing/monobank/capability/')).checkout_enabled === true }
  catch { return false }
}
export function createCheckout(offerId: string, version: number, key: string): Promise<PurchaseOperation> {
  return apiPost('/billing/monobank/checkout/', { offer_id: offerId, offer_version: version, idempotency_key: key })
}
export function purchaseStatus(id: string): Promise<PurchaseOperation> {
  if (!/^[1-9]\d{0,18}$/.test(id)) return Promise.reject(new Error('Invalid operation'))
  return apiGet(`/billing/monobank/operations/${id}/`)
}
export function safePaymentUrl(value: string | null): boolean {
  if (!value) return false
  try { const url = new URL(value); return url.protocol === 'https:' && url.host === 'pay.mbnk.biz' && !url.username && !url.password && !!url.pathname.slice(1) && !url.hash }
  catch { return false }
}
export function checkoutError(error: unknown): string {
  const code = (error as { response?: { data?: { code?: string } } })?.response?.data?.code
  if (code === 'PROMO_ALREADY_USED') return 'Ви вже скористалися цією акцією.'
  if (code === 'OUTSIDE_SALES_WINDOW' || code === 'SALES_DISABLED' || code === 'CHECKOUT_DISABLED' || code === 'OWNER_APPROVAL_REQUIRED') return 'Оформлення цієї пропозиції наразі недоступне.'
  if (code === 'LEGACY_ACCESS_REVIEW_REQUIRED') return 'Зверніться до підтримки, щоб зберегти умови вашого чинного доступу.'
  return 'Не вдалося перевірити оплату. Спробуйте перевірити стан пізніше. Не створюйте повторну оплату.'
}

export function navigateCheckout(url: string): void { window.location.assign(url) }
