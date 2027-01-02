<template>
  <div v-if="open" class="quick-add-modal" @keydown.esc.stop.prevent="cancel" @keydown.tab="trapFocus">
    <div class="quick-add-modal__backdrop" @click="cancel"></div>
    <section ref="dialogRef" class="quick-add-modal__content panel" role="dialog" aria-modal="true" aria-label="Додати задачу" tabindex="-1">
      <div class="quick-add-modal__header">
        <h3 class="quick-add-modal__title">Додати задачу</h3>
        <p class="muted quick-add-modal__subtitle">{{ subtitle }}</p>
      </div>

      <label class="field">
        <span>Назва задачі</span>
        <input
          ref="inputRef"
          v-model="titleDraft"
          class="input"
          type="text"
          maxlength="255"
          :placeholder="placeholder"
          :disabled="writeBlocked"
          @keydown.enter.prevent="submit"
        />
      </label>

      <div v-if="fieldError || error" class="form-error" role="alert">{{ fieldError || error }}</div>
      <p v-if="permissionLoading" class="muted" role="status">Перевіряємо доступ до запису…</p>
      <div v-if="permissionUnavailable" class="form-error" role="alert">
        Не вдалося перевірити доступ до запису.
        <button class="btn btn--ghost btn--sm" type="button" @click="emit('retry-permissions')">Повторити перевірку</button>
      </div>

      <div class="quick-add-modal__actions">
        <button class="btn btn--sm" type="button" :disabled="pending || writeBlocked" @click="submit">
          {{ pending ? 'Додаємо…' : 'Додати' }}
        </button>
        <button class="btn btn--ghost btn--sm" type="button" :disabled="pending" @click="emit('cancel')">
          Скасувати
        </button>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    open: boolean
    pending?: boolean
    writeBlocked?: boolean
    permissionLoading?: boolean
    permissionUnavailable?: boolean
    error?: string
    subtitle?: string
    placeholder?: string
  }>(),
  {
    pending: false,
    writeBlocked: false,
    error: '',
    subtitle: '',
    placeholder: 'Наприклад, "Підготувати презентацію для клієнта"',
  }
)

const emit = defineEmits<{
  (e: 'cancel'): void
  (e: 'retry-permissions'): void
  (e: 'submit', title: string): void
}>()

const inputRef = ref<HTMLInputElement | null>(null)
const dialogRef = ref<HTMLElement | null>(null)
const titleDraft = ref('')
const fieldError = ref('')

function cancel() {
  if (!props.pending) emit('cancel')
}

function trapFocus(event: KeyboardEvent) {
  const dialog = dialogRef.value
  if (!dialog) return
  const controls = Array.from(dialog.querySelectorAll<HTMLElement>('input:not(:disabled), button:not(:disabled)'))
  const first = controls[0]
  const last = controls.at(-1)
  if (!first || !last) {
    event.preventDefault()
    dialog.focus()
    return
  }
  const active = document.activeElement
  if (active === dialog || (event.shiftKey ? active === first : active === last)) {
    event.preventDefault()
    const target = event.shiftKey ? last : first
    target.focus()
  }
}

function resetForm() {
  titleDraft.value = ''
  fieldError.value = ''
}

function submit() {
  if (props.pending || props.writeBlocked) return
  const normalized = titleDraft.value.trim()
  if (!normalized) {
    fieldError.value = 'Вкажіть назву задачі.'
    return
  }
  fieldError.value = ''
  emit('submit', normalized)
}

watch(
  () => [props.open, props.writeBlocked] as const,
  async ([isOpen, blocked]) => {
    if (!isOpen) {
      resetForm()
      return
    }
    fieldError.value = ''
    await nextTick()
    if (!blocked) inputRef.value?.focus()
    else dialogRef.value?.focus()
  }
)

watch(
  () => props.error,
  () => {
    fieldError.value = ''
  }
)
</script>

<style scoped>
.quick-add-modal {
  position: fixed;
  inset: 0;
  z-index: 70;
  display: grid;
  place-items: center;
  padding: 16px;
}

.quick-add-modal__backdrop {
  position: absolute;
  inset: 0;
  background: rgba(7, 47, 71, 0.28);
}

.quick-add-modal__content {
  position: relative;
  width: min(520px, 100%);
  max-height: calc(100dvh - 32px);
  box-sizing: border-box;
  overflow: auto;
  padding: clamp(16px, 4vw, 22px);
  border: 1px solid var(--pc-border);
  border-radius: var(--pc-radius-panel);
  background: var(--pc-bg-card, #fff);
  box-shadow: var(--pc-shadow-float);
  display: grid;
  gap: 12px;
}

.quick-add-modal__header {
  display: grid;
  gap: 4px;
}

.quick-add-modal__title {
  margin: 0;
  font-size: 20px;
}

.quick-add-modal__subtitle {
  margin: 0;
  font-size: 13px;
}

.quick-add-modal__actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.form-error {
  color: #b3261e;
  background: #fdecea;
  border: 1px solid #f5c2c0;
  border-radius: var(--radius-sm);
  padding: 8px 10px;
}
</style>
