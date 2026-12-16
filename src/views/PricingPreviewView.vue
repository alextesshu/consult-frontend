<template>
  <section class="pricing-preview" aria-labelledby="pricing-preview-title">
    <header class="pricing-preview__notice">
      <p class="pricing-preview__label">Тестовий перегляд · Staging</p>
      <h1 id="pricing-preview-title">Тарифи 2027</h1>
      <p>Синтетичні дані для оцінки дизайну. Ціни, строки та статуси тут не є пропозицією до оплати.</p>
      <p>Продаж нових тарифів не активований. Оформлення та оплата на цій сторінці недоступні.</p>
    </header>
    <PublishedOfferCards :offers="offers" :heading-level="2">
      <template #promo-terms>
        <strong>Тестові умови промо:</strong>
        <span>Без автоматичного продовження.</span>
        <span>Один раз на спеціаліста.</span>
      </template>
    </PublishedOfferCards>
  </section>
</template>

<script setup lang="ts">
import PublishedOfferCards from '../components/PublishedOfferCards.vue'
import { publishedCatalog } from '../test/offerCatalogFixture'

const offers = publishedCatalog().offers
</script>

<style scoped>
.pricing-preview { width: 100%; max-width: 1200px; margin: 0 auto; padding: clamp(20px, 4vw, 48px); display: grid; gap: 32px; }
.pricing-preview__notice { display: grid; gap: 12px; }
.pricing-preview__notice h1, .pricing-preview__notice p { margin: 0; }
.pricing-preview__label { font-weight: 600; color: var(--pc-navy-900, var(--color-primary-600)); }
</style>
