import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { fetchExtraSlotSales, type ExtraSlotSalesCapability } from '../lib/extraSlotSales'

/** Public policy only. No account data, independent activation flag or polling. */
export function useExtraSlotSales(fallback: () => ExtraSlotSalesCapability | null | undefined = () => null) {
  const remote = shallowRef<ExtraSlotSalesCapability | null>(null)
  const boundaryReached = ref(false)
  const serverRejected = ref(false)
  const current = computed(() => remote.value || fallback())
  let timer: ReturnType<typeof setTimeout> | undefined
  let disposed = false
  let deadline = Infinity

  const salesClosed = computed(() =>
    serverRejected.value || boundaryReached.value || current.value?.sales_open === false || fallback()?.sales_open === false
  )
  const salesVerifiedOpen = computed(() => current.value?.sales_open === true && !salesClosed.value)

  function checkBoundary() {
    if (timer) clearTimeout(timer)
    const remaining = deadline - performance.now()
    if (remaining <= 0) boundaryReached.value = true
    else if (Number.isFinite(remaining)) timer = setTimeout(checkBoundary, Math.min(remaining, 2_147_483_647))
  }

  watch(current, (policy) => {
    if (timer) clearTimeout(timer)
    deadline = Infinity
    if (!policy || !policy.sales_open || !policy.closes_at) return
    const remaining = Date.parse(policy.closes_at) - Date.parse(policy.evaluated_at)
    if (!Number.isFinite(remaining)) return
    // Server-relative time avoids the browser timezone or wall-clock setting.
    deadline = performance.now() + Math.max(0, remaining)
    checkBoundary()
  }, { immediate: true })

  async function refreshSales() {
    try {
      const policy = await fetchExtraSlotSales()
      if (!disposed && policy && typeof policy.sales_open === 'boolean') remote.value = policy
    } catch {
      // Unknown public policy is not advertised as open; private rights stay visible.
    }
  }

  function markSalesClosed() {
    serverRejected.value = true
    void refreshSales()
  }

  onMounted(() => { void refreshSales() })
  onBeforeUnmount(() => {
    disposed = true
    if (timer) clearTimeout(timer)
  })
  return { salesClosed, salesVerifiedOpen, markSalesClosed }
}
