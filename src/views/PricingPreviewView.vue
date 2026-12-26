<template>
  <section class="pricing-preview" :class="{ 'pricing-preview--embedded': embedded }" :aria-labelledby="titleId" :data-testid="embedded ? 'home-offer-preview' : 'standalone-offer-preview'">
    <header class="pricing-preview__notice">
      <p class="pricing-preview__label">Тестовий перегляд · Staging</p>
      <component :is="embedded ? 'h2' : 'h1'" :id="titleId">Тарифи 2027</component>
      <p>Синтетичні дані для оцінки дизайну. Ціни, строки та статуси тут не є пропозицією до оплати.</p>
      <p v-if="!embedded">Продаж нових тарифів не активований. Оформлення та оплата на цій сторінці недоступні.</p>
      <template v-else>
        <p>Погоджена модель тарифів 2027 для інформаційного перегляду. Це не опублікований каталог.</p>
        <p>Цей інформаційний блок не публікує каталог і не вмикає продажі. Оформлення та оплата тут недоступні.</p>
        <p>Чинні тарифи та доступні дії залишаються нижче. Раніше надані права зберігаються.</p>
        <p>LEADER — без нових самостійних продажів.</p>
      </template>
    </header>
    <PublishedOfferCards :offers="offers" :heading-level="embedded ? 3 : 2" :allow-checkout="false">
      <template #promo-terms>
        <strong v-if="embedded">Січнева пропозиція можлива лише після окремої погодженої активації та в межах погодженого січневого вікна 2027 року.</strong>
        <template v-else>
          <strong>Тестові умови промо:</strong>
          <span>Без автоматичного продовження.</span>
          <span>Один раз на спеціаліста.</span>
        </template>
      </template>
    </PublishedOfferCards>
  </section>
</template>

<script setup lang="ts">
import PublishedOfferCards from '../components/PublishedOfferCards.vue'
import { publishedCatalog } from '../test/offerCatalogFixture'
import { computed } from 'vue'

const props = withDefaults(defineProps<{ embedded?: boolean }>(), { embedded: false })
const titleId = computed(() => props.embedded ? 'home-offer-preview-title' : 'pricing-preview-title')
const sampleOffers = publishedCatalog().offers
const offers = computed(() => props.embedded
  ? sampleOffers.map(offer => ({ ...offer, available: false, unavailable_reason: offer.unavailable_reason || 'INFORMATIONAL_PREVIEW_ONLY' }))
  : sampleOffers)
</script>

<style scoped>
.pricing-preview { width: 100%; max-width: 1200px; margin: 0 auto; padding: clamp(20px, 4vw, 48px); display: grid; gap: 32px; }
.pricing-preview__notice { display: grid; gap: 12px; }
.pricing-preview--embedded { max-width: none; padding: 0; margin-bottom: 32px; }
.pricing-preview__notice h1, .pricing-preview__notice h2, .pricing-preview__notice p { margin: 0; }
.pricing-preview__label { font-weight: 600; color: var(--pc-navy-900, var(--color-primary-600)); }
</style>
