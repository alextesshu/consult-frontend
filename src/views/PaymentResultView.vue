<template>
  <section class="payment-result">
    <h1>Оплата PRO</h1>
    <p role="status" aria-live="polite">{{ message }}</p>
    <button v-if="!paid" class="btn" type="button" :disabled="busy" @click="refresh">Перевірити стан</button>
    <RouterLink class="btn btn--ghost" to="/cabinet/billing">До тарифів</RouterLink>
  </section>
</template>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { checkoutError, purchaseStatus } from '../lib/monobankCheckout'
const route = useRoute(), busy = ref(false), paid = ref(false)
const text = ref('Перевіряємо серверний статус оплати…')
const message = computed(() => text.value)
async function refresh() {
  if (busy.value) return
  busy.value = true
  try {
    // Redirect/query parameters never establish payment success.
    const id = typeof route.query.operation === 'string' ? route.query.operation : ''
    const op = await purchaseStatus(id)
    paid.value = op.status === 'PAID'
    text.value = paid.value ? 'Оплату підтверджено. Доступ PRO надано.'
      : op.status === 'FAILED' || op.status === 'EXPIRED' ? 'Оплату не завершено. Доступ не змінено.'
      : op.status === 'REVIEW' || op.status === 'CREATING' ? 'Оплата потребує перевірки. Не створюйте повторну оплату; зверніться до підтримки.'
      : 'Очікуємо підтвердження оплати. Перевірте стан пізніше.'
  } catch (error) { paid.value = false; text.value = checkoutError(error) }
  finally { busy.value = false }
}
onMounted(refresh)
</script>
<style scoped>
.payment-result { max-width: 720px; margin: 48px auto; padding: 24px; }
.payment-result .btn { margin: 12px 12px 0 0; }
</style>
