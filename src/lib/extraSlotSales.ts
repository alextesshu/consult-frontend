import { apiGet } from './api'

export const EXTRA_SLOT_SALES_CLOSED = 'EXTRA_CLIENT_SLOT_SALES_CLOSED'
export const EXTRA_SLOT_SALES_CLOSED_COPY = 'Продаж нових додаткових місць закрито. Раніше надані місця збережено.'

export interface ExtraSlotSalesCapability {
  sales_open: boolean
  reason: string | null
  closes_at: string | null
  evaluated_at: string
}

export async function fetchExtraSlotSales(): Promise<ExtraSlotSalesCapability> {
  return apiGet<ExtraSlotSalesCapability>('/billing/extra-client-slot-sales/')
}
