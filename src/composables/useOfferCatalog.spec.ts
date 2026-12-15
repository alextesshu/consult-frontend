import { defineComponent, h } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { inactiveCatalog, publishedCatalog } from '../test/offerCatalogFixture'
import { fetchOfferCatalog } from '../lib/offerCatalog'

vi.mock('../lib/offerCatalog', () => ({ fetchOfferCatalog: vi.fn() }))

beforeEach(() => { vi.resetModules(); vi.clearAllMocks(); vi.useFakeTimers({ toFake: ['performance', 'Date'] }) })
afterEach(() => vi.useRealTimers())

async function setup() {
  const { useOfferCatalog } = await import('./useOfferCatalog')
  let state!: ReturnType<typeof useOfferCatalog>
  const wrapper = mount(defineComponent({ setup() { state = useOfferCatalog(); return () => h('div') } }))
  return { wrapper, state }
}

describe('shared catalog lifecycle', () => {
  it('deduplicates mounted consumers and refreshes on focus only after cooldown', async () => {
    vi.mocked(fetchOfferCatalog).mockResolvedValue(publishedCatalog())
    const a = await setup(), b = await setup()
    await flushPromises()
    expect(fetchOfferCatalog).toHaveBeenCalledTimes(1)
    expect(a.state.publishedOffers.value).toHaveLength(5)
    window.dispatchEvent(new Event('focus'))
    expect(fetchOfferCatalog).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(60001)
    vi.mocked(fetchOfferCatalog).mockResolvedValue(inactiveCatalog)
    window.dispatchEvent(new Event('focus'))
    await flushPromises()
    expect(fetchOfferCatalog).toHaveBeenCalledTimes(2)
    expect(b.state.hasPublishedOffers.value).toBe(false)
    a.wrapper.unmount(); b.wrapper.unmount()
    vi.advanceTimersByTime(60001)
    window.dispatchEvent(new Event('focus'))
    expect(fetchOfferCatalog).toHaveBeenCalledTimes(2)
  })
  it.each([inactiveCatalog, { ...publishedCatalog(), offers: [] }])('uses legacy fallback for inactive/empty catalogs', async (catalog) => {
    vi.mocked(fetchOfferCatalog).mockResolvedValue(catalog)
    const { state, wrapper } = await setup()
    await flushPromises()
    expect(state.hasPublishedOffers.value).toBe(false)
    expect(state.publishedOffers.value).toEqual([])
    wrapper.unmount()
  })
  it.each([new Error('offline'), { response: { status: 429, headers: { 'retry-after': '120' } } }])('falls back on failures and honors retry cooldown', async (error) => {
    vi.mocked(fetchOfferCatalog).mockRejectedValue(error)
    const { state, wrapper } = await setup()
    await flushPromises()
    expect(state.hasPublishedOffers.value).toBe(false)
    window.dispatchEvent(new Event('focus'))
    vi.advanceTimersByTime(60001)
    window.dispatchEvent(new Event('focus'))
    await flushPromises()
    expect(fetchOfferCatalog).toHaveBeenCalledTimes(error instanceof Error ? 2 : 1)
    wrapper.unmount()
  })
})
