<template>
  <section class="offer-cards" aria-label="Тарифні пропозиції" data-testid="published-offers">
    <div v-if="start || pro" class="offer-cards__plans">
      <article v-if="start" class="offer-card offer-card--start" aria-label="START">
        <header class="offer-card__header">
          <component :is="`h${headingLevel}`" class="offer-card__title">START</component>
          <p class="offer-card__intro">Для початку приватної практики та роботи з першими клієнтами.</p>
        </header>
        <div class="offer-card__quote">
          <p class="offer-card__price">{{ formatOfferAmount(start.amount_minor!, start.currency) }}</p>
          <p class="offer-card__period">Без оплати</p>
        </div>
        <p class="offer-card__limit">{{ activeClientLimit(start) }}</p>
        <ul class="offer-card__features">
          <li>Публічний профіль спеціаліста</li>
          <li>Запити від клієнтів</li>
          <li>Сесії та календар</li>
        </ul>
        <p v-if="!start.available" class="offer-card__unavailable">Пропозиція наразі недоступна</p>
      </article>
      <article v-if="pro" class="offer-card offer-card--pro" aria-label="PRO">
        <header class="offer-card__header">
          <div class="offer-card__topline">
            <component :is="`h${headingLevel}`" class="offer-card__title">PRO</component>
            <div v-if="monthly && yearly" class="offer-card__cycles" role="group" aria-label="Період оплати PRO">
              <button type="button" :aria-pressed="period === 'monthly'" @click="period = 'monthly'">Місяць</button>
              <button type="button" :aria-pressed="period === 'yearly'" @click="period = 'yearly'">Рік</button>
            </div>
          </div>
          <p class="offer-card__intro">Для регулярної роботи та розвитку приватної практики.</p>
        </header>
        <div class="offer-card__quote" aria-live="polite" aria-atomic="true">
          <p class="offer-card__price">{{ formatOfferAmount(pro.amount_minor!, pro.currency) }}</p>
          <p class="offer-card__period">За {{ calendarDuration(pro) }}</p>
          <p v-if="proSaving !== null" class="offer-card__saving">Економія {{ formatOfferAmount(proSaving, pro.currency) }} порівняно з {{ pro.access_duration?.count }} місячними оплатами.</p>
        </div>
        <p class="offer-card__limit">{{ activeClientLimit(pro) }}</p>
        <ul class="offer-card__features">
          <li>Усе зі START</li>
          <li>Власний блог</li>
          <li>Розширена аналітика практики</li>
          <li>Email-нагадування про сесії</li>
        </ul>
        <OfferCheckoutButton v-if="allowCheckout" :offer="pro" />
        <p v-if="!pro.available" class="offer-card__unavailable" role="status">Пропозиція наразі недоступна</p>
      </article>
    </div>
    <aside v-if="promo" class="offer-promo" aria-label="Новорічна пропозиція PRO">
      <div class="offer-promo__intro">
        <p class="offer-promo__label">Новорічна пропозиція</p>
        <component :is="`h${headingLevel}`" class="offer-promo__title">{{ calendarDuration(promo) }} PRO</component>
        <p v-if="salesDateRange(promo)" class="offer-promo__window">{{ salesDateRange(promo) }}</p>
        <p v-if="!promo.available" class="offer-promo__unavailable" role="status">Акція наразі недоступна</p>
      </div>
      <div class="offer-promo__quote">
        <p class="offer-promo__price">{{ formatOfferAmount(promo.amount_minor!, promo.currency) }}</p>
        <p v-if="promoSaving !== null" class="offer-promo__saving">Економія {{ formatOfferAmount(promoSaving, promo.currency) }} порівняно з {{ promo.access_duration?.count }} місячними оплатами.</p>
      </div>
      <OfferCheckoutButton v-if="allowCheckout" :offer="promo" />
      <div v-if="$slots['promo-terms']" class="offer-promo__terms"><slot name="promo-terms" /></div>
    </aside>
    <p v-if="!start && !pro && !promo">Нові пропозиції наразі недоступні.</p>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import OfferCheckoutButton from './OfferCheckoutButton.vue'
import { formatOfferAmount, type PricingOffer } from '../lib/offerCatalog'
import { activeClientLimit, calendarDuration, salesDateRange, savingAgainstMonthly, selectPricingOffer } from '../lib/pricingPresentation'

const props = withDefaults(defineProps<{ offers: readonly PricingOffer[]; headingLevel?: 2 | 3; allowCheckout?: boolean }>(), { headingLevel: 3, allowCheckout: false })
const period = ref<'monthly' | 'yearly'>('monthly')
const start = computed(() => selectPricingOffer(props.offers, 'start'))
const monthly = computed(() => selectPricingOffer(props.offers, 'monthly'))
const yearly = computed(() => selectPricingOffer(props.offers, 'yearly'))
const promo = computed(() => selectPricingOffer(props.offers, 'promo'))
const pro = computed(() => period.value === 'yearly' ? yearly.value ?? monthly.value : monthly.value ?? yearly.value)
const proSaving = computed(() => savingAgainstMonthly(pro.value, monthly.value))
const promoSaving = computed(() => savingAgainstMonthly(promo.value, monthly.value))
</script>

<style scoped>
.offer-cards { display: grid; gap: 24px; width: 100%; min-width: 0; }
.offer-cards__plans { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; }
.offer-card { display: flex; flex-direction: column; gap: 24px; min-width: 0; padding: clamp(24px, 3vw, 36px); border: 1px solid var(--pc-border-hair, var(--border)); border-radius: var(--pc-radius-lg, var(--radius-xl)); background: var(--pc-bg-card, var(--surface)); color: var(--pc-text-main, var(--text)); overflow-wrap: anywhere; }
.offer-card p, .offer-card__title, .offer-promo p, .offer-promo__title { margin: 0; }
.offer-card__header { display: grid; gap: 12px; }
.offer-card__topline { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; }
.offer-card .offer-card__title, .offer-promo .offer-promo__title { color: inherit; font-size: 24px; line-height: 1.3; font-weight: 500; }
.offer-card__intro { max-width: 40ch; line-height: 1.6; }
.offer-card__quote { display: grid; align-content: start; gap: 8px; min-height: 112px; }
.offer-card__price, .offer-promo__price { font-size: clamp(32px, 4vw, 44px); line-height: 1.2; font-weight: 600; }
.offer-card__period, .offer-card__saving, .offer-promo__saving { font-size: 14px; line-height: 1.6; }
.offer-card__limit { border-top: 1px solid currentColor; padding-top: 24px; font-weight: 500; }
.offer-card__features { display: grid; gap: 12px; margin: 0; padding-left: 20px; line-height: 1.6; }
.offer-card--pro { background: var(--pc-navy-900, #12345a); border-color: var(--pc-navy-900, #12345a); color: #fff; }
.offer-card__cycles { display: inline-flex; align-self: flex-start; gap: 4px; padding: 4px; border: 1px solid #ffffff70; border-radius: var(--pc-radius-pill, var(--radius-pill)); }
.offer-card__cycles button { min-height: 44px; min-width: 70px; padding: 8px 12px; border: 0; border-radius: inherit; background: transparent; color: inherit; font: inherit; cursor: pointer; }
.offer-card__cycles button[aria-pressed="true"] { background: #fff; color: var(--pc-navy-900, #12345a); }
.offer-card__cycles button:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }
.offer-card__unavailable { font-size: 14px; margin-top: auto !important; }
.offer-promo { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); align-items: center; gap: 24px 32px; padding: clamp(24px, 3vw, 32px); border: 1px solid var(--pc-teal-500, #8fcbc8); border-radius: var(--pc-radius-lg, var(--radius-xl)); background: var(--pc-teal-100, #eef8f7); color: var(--pc-navy-900, #12345a); overflow-wrap: anywhere; }
.offer-promo__intro, .offer-promo__quote { display: grid; gap: 12px; min-width: 0; }
.offer-promo__label { font-size: 14px; font-weight: 500; color: var(--pc-teal-ink, #1f5e5a); }
.offer-promo__window, .offer-promo__unavailable { line-height: 1.6; }
.offer-promo__terms { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 8px 24px; padding-top: 16px; border-top: 1px solid var(--pc-teal-500, #8fcbc8); font-size: 14px; line-height: 1.6; }
@media (max-width: 767px) {
  .offer-cards__plans, .offer-promo { grid-template-columns: minmax(0, 1fr); }
  .offer-card__quote { min-height: 0; }
}
</style>
