<template>
  <section class="offer-cards" aria-label="Тарифні пропозиції" data-testid="published-offers">
    <article v-for="offer in offers" :key="`${offer.offer_id}:${offer.version}`" class="offer-card" :class="{ 'offer-card--pro': offer.plan === 'PRO' }">
      <component :is="`h${headingLevel}`" class="offer-card__title">{{ offerTitle(offer) }}</component>
      <p class="offer-card__price" :class="{ 'offer-card__price--unavailable': offer.amount_minor === null }">{{ offer.amount_minor === null ? 'Нові продажі недоступні' : formatOfferAmount(offer.amount_minor, offer.currency) }}</p>
      <p v-if="offer.access_duration || offer.plan === 'START'">{{ offerDuration(offer) }}</p>
      <p>Ліміт активних клієнтів: {{ offer.active_client_limit }}</p>
      <p v-if="offerWindow(offer)" class="offer-card__detail">{{ offerWindow(offer) }}</p>
      <p v-if="annualSaving(offer, offers) !== null" class="offer-card__detail">
        Економія {{ formatOfferAmount(annualSaving(offer, offers)!, offer.currency) }} порівняно з 12 місячними оплатами.
      </p>
      <p v-if="offer.plan !== 'LEADER'" class="offer-card__status">{{ offer.available ? 'Доступна' : 'Зараз недоступна' }}</p>
    </article>
  </section>
</template>

<script setup lang="ts">
import { annualSaving, formatOfferAmount, offerDuration, offerTitle, offerWindow, type PricingOffer } from '../lib/offerCatalog'

withDefaults(defineProps<{ offers: readonly PricingOffer[]; headingLevel?: 2 | 3 }>(), { headingLevel: 3 })
</script>

<style scoped>
.offer-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 250px), 1fr)); gap: 24px; width: 100%; min-width: 0; }
.offer-card { display: flex; flex-direction: column; gap: 16px; min-width: 0; padding: 28px; border: 1px solid var(--pc-border, var(--border)); border-radius: var(--pc-radius-xl, var(--radius-xl)); background: var(--pc-bg-card, var(--surface)); color: var(--pc-text-main, var(--text)); font-family: inherit; overflow-wrap: anywhere; }
.offer-card p, .offer-card__title { margin: 0; }
.offer-card__title { font-size: 20px; font-weight: 500; }
.offer-card .offer-card__title { color: inherit; }
.offer-card__price { font-size: clamp(26px, 3vw, 36px); font-weight: 600; line-height: 1.2; }
.offer-card__price--unavailable { font-size: 20px; line-height: 1.5; }
.offer-card--pro { background: var(--pc-navy-900, var(--color-primary-600)); color: white; }
.offer-card__detail { font-size: 14px; line-height: 1.6; }
.offer-card__status { margin-top: auto !important; padding-top: 12px; font-weight: 500; }
@media (max-width: 600px) { .offer-card { padding: 24px; } }
</style>
