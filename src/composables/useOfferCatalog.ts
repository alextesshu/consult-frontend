import { computed, onBeforeUnmount, onMounted, shallowRef } from 'vue'
import { fetchOfferCatalog, type OfferCatalog } from '../lib/offerCatalog'

// Public metadata is shared across pages. No polling, preview flags or auth data.
const catalog = shallowRef<OfferCatalog | null>(null)
let pending: Promise<void> | null = null
let nextRequestAt = -Infinity
const CACHE_MS = 60_000

function failureDelay(error: unknown): number {
  const response = (error as { response?: { status?: number; headers?: Record<string, unknown> } } | null)?.response
  if (response?.status !== 429) return CACHE_MS
  const header = response.headers?.['retry-after']
  const text = typeof header === 'number' || typeof header === 'string' ? String(header) : ''
  const delay = /^\d+$/.test(text) ? Number(text) * 1000 : Date.parse(text) - Date.now()
  return Number.isFinite(delay) ? Math.max(CACHE_MS, delay) : CACHE_MS
}

async function refreshCatalog(): Promise<void> {
  if (pending) return pending
  if (performance.now() < nextRequestAt) return
  nextRequestAt = performance.now() + CACHE_MS
  pending = (async () => {
    try {
      catalog.value = await fetchOfferCatalog()
    } catch (error) {
      catalog.value = null
      nextRequestAt = performance.now() + failureDelay(error)
    } finally {
      pending = null
    }
  })()
  return pending
}

export function useOfferCatalog() {
  const hasPublishedOffers = computed(() => catalog.value?.status === 'published' && catalog.value.offers.length > 0)
  const publishedOffers = computed(() => hasPublishedOffers.value ? catalog.value!.offers : [])
  onMounted(() => {
    void refreshCatalog()
    window.addEventListener('focus', refreshCatalog)
  })
  onBeforeUnmount(() => window.removeEventListener('focus', refreshCatalog))
  return { hasPublishedOffers, publishedOffers }
}
