<template>
  <div v-if="enabled && offer.available" class="offer-checkout">
    <button class="btn" type="button" :disabled="busy" @click="start">{{ busy ? 'Підготовка…' : 'Обрати PRO' }}</button>
    <p v-if="message" role="status">{{ message }}</p>
  </div>
</template>
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import type { PricingOffer } from '../lib/offerCatalog'
import { checkoutCapability, checkoutError, createCheckout, safePaymentUrl, navigateCheckout } from '../lib/monobankCheckout'
const props = defineProps<{ offer: PricingOffer }>()
const enabled = ref(false), busy = ref(false), message = ref('')
// Keys are per exact financial intent, kept across retries in this mounted UI.
// The backend also reuses the owner's existing open invoice after a page reload.
const keys = new Map<string, string>()
onMounted(async () => { enabled.value = await checkoutCapability() })
async function start() {
  if (busy.value || !enabled.value || !props.offer.available) return
  busy.value = true; message.value = ''
  const identity = `${props.offer.offer_id}:${props.offer.version}`
  try {
    const key = keys.get(identity) ?? crypto.randomUUID(); keys.set(identity, key)
    const op = await createCheckout(props.offer.offer_id, props.offer.version, key)
    if (op.status === 'INVOICE' && safePaymentUrl(op.payment_url)) navigateCheckout(op.payment_url!)
    else navigateCheckout(`/cabinet/billing/payment?operation=${op.operation_id}`)
  } catch (error) { message.value = checkoutError(error) }
  finally { busy.value = false }
}
</script>
<style scoped>
.offer-checkout { margin-top: auto; }
.offer-checkout p { font-size: 14px; line-height: 1.6; }
</style>
