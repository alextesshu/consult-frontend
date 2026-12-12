import { defineComponent, h, ref } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useExtraSlotSales } from './useExtraSlotSales'
import { fetchExtraSlotSales, type ExtraSlotSalesCapability } from '../lib/extraSlotSales'

vi.mock('../lib/extraSlotSales', () => ({ fetchExtraSlotSales: vi.fn() }))
const fetchPolicy = vi.mocked(fetchExtraSlotSales)
const open: ExtraSlotSalesCapability = { sales_open: true, reason: null, closes_at: null, evaluated_at: '2026-12-31T21:59:59Z' }

function setup(fallback = ref<ExtraSlotSalesCapability | null>(null)) {
  let result!: ReturnType<typeof useExtraSlotSales>
  const wrapper = mount(defineComponent({ setup() { result = useExtraSlotSales(() => fallback.value); return () => h('div') } }))
  return { wrapper, result }
}

afterEach(() => { vi.useRealTimers(); vi.resetAllMocks() })

describe('extra-slot sales capability', () => {
  it('does not advertise an unknown or failed public policy as open', async () => {
    fetchPolicy.mockRejectedValue(new Error('offline'))
    const { wrapper, result } = setup()
    await flushPromises()
    expect(result.salesVerifiedOpen.value).toBe(false)
    expect(result.salesClosed.value).toBe(false)
    wrapper.unmount()
  })

  it('keeps inactive sales open and closes at the server-relative boundary despite browser clock skew', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance', 'Date'] })
    vi.setSystemTime('2040-01-01T00:00:00Z')
    fetchPolicy.mockResolvedValue({ ...open, closes_at: '2026-12-31T22:00:00Z' })
    const { wrapper, result } = setup()
    await flushPromises()
    expect(result.salesVerifiedOpen.value).toBe(true)
    await vi.advanceTimersByTimeAsync(999)
    expect(result.salesClosed.value).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(result.salesClosed.value).toBe(true)
    expect(fetchPolicy).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('honors a private closed capability even when a stale public response says open', async () => {
    fetchPolicy.mockResolvedValue(open)
    const { wrapper, result } = setup(ref({ ...open, sales_open: false, reason: 'EXTRA_CLIENT_SLOT_SALES_CLOSED' }))
    await flushPromises()
    expect(result.salesClosed.value).toBe(true)
    wrapper.unmount()
  })

  it('immediately honors a 409 and does not reopen from a stale refresh', async () => {
    fetchPolicy.mockResolvedValue(open)
    const { wrapper, result } = setup()
    await flushPromises()
    result.markSalesClosed()
    await flushPromises()
    expect(result.salesClosed.value).toBe(true)
    wrapper.unmount()
  })

  it('clears its boundary timer on unmount', async () => {
    vi.useFakeTimers()
    fetchPolicy.mockResolvedValue({ ...open, closes_at: '2026-12-31T22:00:00Z' })
    const { wrapper } = setup()
    await flushPromises()
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('ignores a pending response completed after unmount', async () => {
    let resolve!: (policy: ExtraSlotSalesCapability) => void
    fetchPolicy.mockReturnValue(new Promise((done) => { resolve = done }))
    const { wrapper, result } = setup()
    wrapper.unmount()
    resolve({ ...open, sales_open: false, reason: 'EXTRA_CLIENT_SLOT_SALES_CLOSED' })
    await flushPromises()
    expect(result.salesClosed.value).toBe(false)
  })
})
