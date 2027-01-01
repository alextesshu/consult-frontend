import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import {
  fetchPracticeBoardCapabilities,
  getPracticeBoardRestrictionMessage,
  type PracticeBoardCapabilities,
} from '../lib/specialistPracticeBoard'
import { useAuthStore } from '../stores/auth'

export function usePracticeBoardCapabilities() {
  const auth = useAuthStore()
  const capabilities = ref<PracticeBoardCapabilities | null>(null)
  const loading = ref(false)
  const unavailable = ref(false)
  const quickAddRestriction = computed(() => {
    const current = capabilities.value
    return current && !current.can_quick_add ? getPracticeBoardRestrictionMessage(current.reason) : ''
  })
  let inFlight: Promise<void> | null = null
  let version = 0

  function refresh(supersede = false): Promise<void> {
    if (inFlight && !supersede) return inFlight
    const request = ++version
    capabilities.value = null
    loading.value = true
    unavailable.value = false
    inFlight = fetchPracticeBoardCapabilities()
      .then((response) => {
        if (request === version) capabilities.value = response
      })
      .catch(() => {
        if (request === version) unavailable.value = true
      })
      .finally(() => {
        if (request !== version) return
        loading.value = false
        inFlight = null
      })
    return inFlight
  }

  function refreshOnFocus() {
    if (version > 0) void refresh()
  }

  watch(
    [() => auth.authEpoch, () => auth.user?.id, () => auth.me?.access_state, () => auth.me?.effective_entitlements?.plan],
    () => { if (version > 0) void refresh(true) }
  )
  onMounted(() => window.addEventListener('focus', refreshOnFocus))
  onUnmounted(() => {
    version += 1
    window.removeEventListener('focus', refreshOnFocus)
  })

  return { capabilities, loading, unavailable, quickAddRestriction, refresh }
}
