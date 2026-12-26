<template>
  <section class="profile">
    <header class="profile__hero">
      <div class="profile__hero-main">
        <h1 class="title profile__title">Керування публічним профілем</h1>
        <p class="muted profile__subtitle">
          Заповніть інформацію, яка допоможе клієнту зрозуміти ваш підхід, формат роботи й спосіб зв’язку.
        </p>
      </div>
    </header>

    <div v-if="showPublicProfileNotPublishedHint" class="profile-notice" role="status">
      <p class="profile-notice__text">
        Публічний профіль ще не опубліковано. Заповніть профіль і увімкніть його для перегляду.
      </p>
      <RouterLink class="btn btn--ghost btn--sm" to="/cabinet/profile">
        Перейти до налаштувань профілю
      </RouterLink>
    </div>

    <div v-if="loading" class="muted" style="margin-top: 12px;">Завантаження профілю...</div>
    <div v-else-if="error && !profileLoaded" class="form-error" style="margin-top: 12px;">{{ error }}</div>

            <form v-else class="profile-grid" @submit.prevent="onSave">
      <div v-if="error && !isDirty" class="form-error">{{ error }}</div>
      <section
        class="profile-summary-card"
        aria-label="Стан публічної сторінки"
        @focusin="trackProfileSectionOpened('publication')"
      >
        <div class="profile-summary-card__group profile-summary-card__group--publication">
          <div class="profile-summary-card__eyebrow">Публічна сторінка</div>
          <div class="profile-summary-card__status">
            <span class="profile-summary-card__dot" :class="publicationStatusDotClass" aria-hidden="true"></span>
            <span>{{ publicationStatusText }}</span>
          </div>
          <p class="profile-summary-card__text">{{ publicationStatusHint }}</p>
        </div>

        <div class="profile-summary-card__group profile-summary-card__group--readiness">
          <div class="profile-summary-card__header">
            <h2 class="profile-summary-card__title">Готовність профілю</h2>
            <span class="profile-summary-card__count">{{ publicProfileReadinessCountText }}</span>
          </div>
          <p class="profile-summary-card__text">{{ publicProfileReadinessHelper }}</p>
          <p v-if="firstMissingProfileReadinessMessage" class="profile-summary-card__text">
            {{ firstMissingProfileReadinessMessage }}
          </p>
          <div v-if="missingProfileReadinessItems.length" class="profile-summary-card__missing">
            <span class="profile-summary-card__missing-label">Не вистачає:</span>
            <button
              v-for="item in missingProfileReadinessItems"
              :key="item.key"
              class="profile-summary-card__chip profile-summary-card__chip--action"
              type="button"
              :aria-label="`Перейти до розділу: ${item.label || readinessLabelByKey[item.key] || item.key}`"
              @click="onProfileReadinessChipClick(item)"
            >
              {{ item.label || readinessLabelByKey[item.key] || item.key }}
            </button>
          </div>
        </div>

        <div class="profile-summary-card__actions">
          <button
            v-if="profilePrimaryActionKind !== 'open' && profilePrimaryActionKind !== 'pending'"
            class="btn profile-summary-card__primary-action"
            type="button"
            :aria-label="profilePrimaryActionLabel"
            @click="onProfilePrimaryAction"
          >
            {{ profilePrimaryActionLabel }}
          </button>
          <div
            v-if="profilePrimaryActionKind === 'open' || canSharePublicProfile"
            class="profile-summary-card__public-actions"
          >
            <a
              v-if="profilePrimaryActionKind === 'open'"
              class="btn profile-summary-card__primary-action"
              :href="publicUrl"
              target="_blank"
              rel="noreferrer"
            >
              {{ profilePrimaryActionLabel }}
            </a>
            <button
              v-if="canSharePublicProfile"
              ref="profileShareButtonRef"
              class="btn btn--ghost profile-summary-card__share-action"
              type="button"
              @click="profileShareDialogOpen = true"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18">
                <path d="M18 8a3 3 0 1 0-2.83-4A3 3 0 0 0 15 5c0 .2.02.39.06.57L8.9 9.08A3 3 0 0 0 7 8.4a3 3 0 1 0 1.9 5.52l6.16 3.51A3 3 0 0 0 15 18a3 3 0 1 0 .83-2.07l-6.1-3.48c.17-.52.17-.98 0-1.5l6.1-3.48A3 3 0 0 0 18 8Z" fill="currentColor" />
              </svg>
              Поділитися профілем
            </button>
          </div>
          <p v-if="profilePrimaryActionKind === 'open'" class="profile-summary-card__action-helper">
            Відкриється сторінка, яку бачать клієнти.
          </p>
          <button
            v-if="showUnpublishAction"
            class="btn btn--ghost profile-summary-card__secondary-action"
            type="button"
            @click="showDisablePublicProfileConfirm = true"
          >
            Зняти з публікації
          </button>
        </div>
      </section>

      <section class="panel panel--highlight">
        <div class="panel__header">
          <div>
            <h2 class="panel__title">Для клієнтів та соціальних мереж</h2>
            <p class="panel__hint">
              Скопіюйте посилання, щоб надіслати його клієнтам або додати в соціальні мережі.
              На сторінці клієнти побачать інформацію про вас і зможуть скористатися
              налаштованим способом запису або звернення.
            </p>
          </div>
        </div>
        <div class="form" style="margin-top: 12px;">
          <section class="profile-link-callout" aria-label="Ваше посилання">
            <div class="profile-link-callout__label">Ваше посилання</div>
            <code class="slug profile-link-callout__url" title="Повне посилання, яким можна ділитися з клієнтами.">
              {{ publicCopyUrl || 'Посилання буде доступне після збереження slug.' }}
            </code>
            <div class="slug-row">
              <button
                class="btn btn--ghost"
                type="button"
                :disabled="!isPublicProfilePublished || !publicCopyUrl"
                title="Скопіювати посилання в буфер обміну."
                @click="onCopyLink"
              >
                Копіювати посилання
              </button>
              <button
                class="btn btn--ghost"
                type="button"
                :disabled="slugSaving"
                @click="startSlugEdit"
              >
                Змінити адресу
              </button>
            </div>
            <div v-if="!isPublicProfilePublished" class="field-help">
              Посилання стане доступним клієнтам після публікації сторінки.
            </div>
            <div v-if="slugEditOpen" class="slug-edit">
              <div class="slug-edit__preview">
                Попередній вигляд: <code>{{ slugPreviewPath || '/s/' }}</code>
              </div>
              <label class="field">
                <span class="muted">Нова адреса</span>
                <div class="slug-input">
                  <span class="slug-input__prefix">/s/</span>
                  <input
                    v-model.trim="slugDraft"
                    class="input"
                    type="text"
                    inputmode="text"
                    autocomplete="off"
                    spellcheck="false"
                    placeholder="ваш-slug"
                    :disabled="slugSaving"
                  />
                </div>
              </label>
              <div class="slug-edit__actions">
                <button class="btn btn--ghost btn--sm" type="button" :disabled="slugSaving" @click="cancelSlugEdit">
                  Скасувати
                </button>
                <button class="btn btn--sm" type="button" :disabled="slugSaving || !slugDraft.trim()" @click="saveSlug">
                  {{ slugSaving ? 'Збереження...' : 'Зберегти адресу' }}
                </button>
              </div>
              <div class="muted" style="font-size: 12px;">
                Використайте латинські літери, цифри або дефіс.
              </div>
              <div v-if="slugError" class="form-error">{{ slugError }}</div>
            </div>
            <div
              v-if="copyStatus"
              class="profile-link-callout__status"
              :class="{ 'profile-link-callout__status--success': copyStatus === 'Посилання скопійовано' }"
            >
              {{ copyStatus }}
            </div>
          </section>
          <section
            class="profile-search-visibility"
            aria-labelledby="profile-search-visibility-title"
            @focusin="trackProfileSectionOpened('search_visibility')"
          >
            <div class="profile-search-visibility__eyebrow">Добровільна видимість</div>
            <h3 id="profile-search-visibility-title">Поява в пошуку Pro Consult</h3>
            <p>
              Дозвольте клієнтам знаходити вашу сторінку через пошук спеціалістів у Pro Consult.
            </p>
            <label class="check">
              <input
                v-model="profile.is_search_visible"
                type="checkbox"
                :disabled="!canChangeSearchVisibility || (isEmailUnverified && !profile.is_search_visible)"
              />
              Показувати мою сторінку в пошуку
            </label>
            <div class="field-help">{{ searchVisibilityHelper }}</div>
          </section>
        </div>
      </section>

      <section class="panel" id="journal" @focusin="trackProfileSectionOpened('basics')">
        <div class="panel__header">
          <div>
            <h2 class="panel__title">Основні дані</h2>
            <p class="panel__hint">
              Ці поля формують перше враження на публічній сторінці. У пошуку спеціалістів вони зʼявляються лише якщо
              окремо увімкнено видимість у пошуку.
            </p>
          </div>
        </div>
        <div class="form form--profile-basics" style="margin-top: 12px;">
          <div class="form-group">
            <label class="field" data-readiness-key="display_name">
              <span class="field-label">Публічне ім'я</span>
              <input
                v-model="profile.public_display_name"
                class="input"
                type="text"
                maxlength="120"
                aria-label="Публічне ім’я"
                placeholder="Напр. Олена Коваль"
              />
              <div class="field-help">
                Так ваше ім’я буде відображатися у публічному профілі. Можна вказати повне ім’я або скорочений варіант.
              </div>
            </label>
            <label class="field">
              <span class="field-label">Професійний фокус</span>
              <select
                v-model="profile.professional_focus"
                class="input input--select"
                data-testid="professional-focus-select"
              >
                <option :value="null">Оберіть тип практики</option>
                <option v-for="option in professionalFocusOptions" :key="option.value" :value="option.value">
                  {{ option.label }}
                </option>
              </select>
              <div class="field-help">Як ви позиціонуєте свою практику на платформі.</div>
            </label>
            <label
              class="field"
              :class="{ 'field--attention': profileFocusAttentionKey === 'specializations' }"
              data-readiness-key="specializations"
              data-testid="profile-specializations-field"
            >
              <span class="field-label">Спеціалізації</span>
              <div class="chip-field">
                <div class="chip" v-for="(spec, index) in specializationList" :key="`${spec}-${index}`">
                  <span>{{ spec }}</span>
                  <button type="button" class="chip-remove" @click.stop.prevent="removeSpecialization(index)">×</button>
                </div>
                <input
                  v-model="specializationInput"
                  class="input chip-input"
                  type="text"
                  list="specializationOptions"
                  placeholder="введіть спеціалізацію"
                  @input="onSpecializationInput"
                  @keydown.enter.prevent="addSpecialization()"
                  @keydown="onSpecializationKeydown"
                />
                <datalist id="specializationOptions">
                  <option v-for="option in specializationPresetOptions" :key="option" :value="option" />
                </datalist>
              </div>
              <div class="quick-suggestions" data-testid="specialization-suggestions">
                <div class="quick-suggestions__title">Рекомендовані спеціалізації</div>
                <div class="quick-suggestions__chips">
                  <button
                    v-for="suggestion in specializationPresetOptions"
                    :key="`specialization-suggestion-${suggestion}`"
                    type="button"
                    class="quick-suggestion-chip"
                    :class="{ 'is-selected': isSpecializationSelected(suggestion) }"
                    :disabled="isSpecializationSelected(suggestion)"
                    data-testid="specialization-suggestion-chip"
                    @click="appendSpecializationSuggestion(suggestion)"
                  >
                    {{ suggestion }}
                  </button>
                </div>
              </div>
              <div v-if="showOtherSpecialization" class="chip-field" style="margin-top: 8px;">
                <input
                  v-model="otherSpecializationInput"
                  class="input chip-input"
                  type="text"
                  placeholder="Впишіть спеціалізацію"
                  @keydown.enter.prevent="addOtherSpecialization"
                />
                <button class="btn btn--ghost btn--sm" type="button" @click="addOtherSpecialization">
                  Додати
                </button>
              </div>
            </label>
            <div class="field">
              <label class="field-label" for="language-input">Мови</label>
              <div class="chip-field">
                <div class="chip" v-for="(language, index) in languageList" :key="`${language}-${index}`">
                  <span>{{ language }}</span>
                  <button
                    type="button"
                    class="chip-remove"
                    @mousedown.stop
                    @click.stop="removeLanguage(language, index)"
                  >
                    ×
                  </button>
                </div>
                <input
                  id="language-input"
                  v-model="languageInput"
                  class="input chip-input"
                  type="text"
                  list="languageOptions"
                  placeholder="введіть мову"
                  @input="onLanguageInput"
                  @keydown.enter.prevent="addLanguage()"
                  @keydown="onLanguageKeydown"
                />
                <datalist id="languageOptions">
                  <option v-for="language in languageOptions" :key="language" :value="language" />
                </datalist>
              </div>
              <div class="field-help">
                Можна додавати скільки завгодно мов. Підказки працюють за першими літерами.
              </div>
            </div>
            <div class="field">
              <label class="field-label" for="profileLocation">Локація</label>
              <input
                id="profileLocation"
                v-model="profile.location"
                class="input"
                type="text"
                placeholder="Місто / країна"
                :aria-describedby="visibilityDescriptionIds('location', hasLocationValue && !profile.show_location)"
              />
              <ProfileVisibilityControl
                v-model="profile.show_location"
                control-id="location"
                field-label="Локація"
                :has-value="hasLocationValue"
                hidden-warning="Локація заповнена, але не показується клієнтам."
              />
            </div>
          </div>
          <div class="form-group">
            <div class="field field--format" data-readiness-key="work_format">
              <span class="field-label field-label--section">Формат консультацій</span>
              <div class="meeting-format-controls">
                <label class="check">
                  <input v-model="profile.offers_online" type="checkbox" />
                  Доступно онлайн
                </label>
                <label class="check">
                  <input v-model="profile.offers_offline" type="checkbox" />
                  Доступно офлайн
                </label>
              </div>
              <div class="field-help">
                Оберіть щонайменше один формат.
              </div>
            </div>
            <label v-if="profile.offers_offline" class="field">
              <span class="field-label">Локація для офлайн-зустрічей</span>
              <input
                v-model="profile.offline_location"
                class="input"
                type="text"
                placeholder="Напр. Київ, вул. ... або назва кабінету"
              />
            </label>
            <label class="field">
              <span class="field-label">Досвід роботи</span>
              <select v-model.number="profile.experience_years" class="input input--select" required>
                <option v-for="option in experienceOptions" :key="option.value" :value="option.value">
                  {{ option.label }}
                </option>
              </select>
              <div class="field-help">
                Це поле обов’язкове і відображається у публічному профілі.
              </div>
            </label>
          </div>
          <div class="form-group">
            <div class="field offer-settings">
              <span class="field-label field-label--section">Публічний запис</span>
              <div class="meeting-format-controls">
                <label class="check">
                  <input v-model="profile.public_booking_mode" type="radio" value="request_only" />
                  Лише запити без вибору часу
                </label>
                <label class="check">
                  <input v-model="profile.public_booking_mode" type="radio" value="direct_booking" />
                  Дозволити клієнтам обирати час
                </label>
              </div>
              <ProfileVisibilityControl
                :model-value="Boolean(profile.show_public_availability)"
                control-id="public-availability"
                field-label="Публічні вільні вікна"
                visible-label="Показувати вільні вікна"
                hidden-label="Не показувати вільні вікна"
                visible-status="Вільні вікна показуються на публічній сторінці"
                hidden-status="Вільні вікна приховані від клієнтів"
                :available="profile.public_booking_mode === 'direct_booking'"
                unavailable-text="Щоб показувати вільні вікна, дозвольте клієнтам обирати час."
                @update:model-value="profile.show_public_availability = $event"
              />
              <div class="field-help">
                Коли клієнти можуть обирати час, ці налаштування керують тим, як публічний профіль показує вільні вікна.
              </div>
              <div v-if="profile.public_booking_mode === 'direct_booking'" class="slot-policy-block">
                <div class="slot-policy-heading">Коли кілька клієнтів обирають той самий час</div>
                <div class="slot-policy-options" role="radiogroup" aria-label="Політика запитів на один час">
                  <label class="slot-policy-option">
                    <input v-model="profile.public_booking_slot_policy" type="radio" value="single_hold" />
                    <span>
                      <strong>Один запит на один час</strong>
                      <small>
                        Коли клієнт залишає запит на конкретний час, цей час тимчасово прибирається з публічного профілю, доки ви не підтвердите або не відхилите запит.
                      </small>
                    </span>
                  </label>
                  <label class="slot-policy-option">
                    <input v-model="profile.public_booking_slot_policy" type="radio" value="parallel_requests" />
                    <span>
                      <strong>Дозволити кілька запитів на один час</strong>
                      <small>
                        Один і той самий час може бути доступний кільком клієнтам. Ви самі оберете, який запит підтвердити.
                      </small>
                    </span>
                  </label>
                </div>
              </div>
            </div>
          </div>
          <div class="form-group">
            <div class="field" data-readiness-key="price_decision">
              <label class="field-label" for="standardSessionPrice">Ціна за одну стандартну консультацію</label>
              <div class="field-row">
                <input
                  id="standardSessionPrice"
                  v-model="profile.price"
                  class="input"
                  type="text"
                  inputmode="decimal"
                  pattern="^[0-9]*([.,][0-9]{0,2})?$"
                  placeholder="1000"
                  :aria-describedby="visibilityDescriptionIds('standard-price', hasStandardPrice && !profile.show_price)"
                  @input="onPriceInput"
                />
                <select v-model="profile.price_currency" class="input input--select">
                  <option value="UAH">грн</option>
                  <option value="USD">$</option>
                  <option value="EUR">€</option>
                </select>
              </div>
              <ProfileVisibilityControl
                v-model="profile.show_price"
                control-id="standard-price"
                field-label="Основна вартість"
                :has-value="hasStandardPrice"
                hidden-warning="Вартість заповнена, але не показується клієнтам."
              />
            </div>
            <label class="field">
              <span class="field-label">Стандартна сесія (тривалість)</span>
              <select
                v-model.number="profile.standard_session_duration_minutes"
                class="input input--select"
                aria-label="Стандартна сесія (тривалість)"
              >
                <option v-for="option in standardDurationOptions" :key="option" :value="option">
                  {{ option }} хв
                </option>
              </select>
              <div class="field-help">
                Ця тривалість використовується як типова для звичайних сесій.
              </div>
            </label>
            <label class="field">
              <span class="field-label">Ознайомча сесія (тривалість)</span>
              <select v-model.number="profile.intro_duration_minutes" class="input input--select">
                <option :value="15">15 хв</option>
                <option :value="30">30 хв</option>
                <option :value="45">45 хв</option>
                <option :value="60">60 хв</option>
              </select>
            </label>
            <div class="field">
              <label class="field-label" for="introSessionPrice">Вартість ознайомчої сесії</label>
              <div class="field-row">
                <input
                  id="introSessionPrice"
                  v-model="profile.intro_price"
                  class="input"
                  type="text"
                  inputmode="decimal"
                  pattern="^[0-9]*([.,][0-9]{0,2})?$"
                  placeholder="0"
                  :aria-describedby="visibilityDescriptionIds('intro-price', hasIntroPrice && !profile.show_intro_price)"
                  @input="onIntroPriceInput"
                />
                <select v-model="profile.intro_price_currency" class="input input--select">
                  <option value="UAH">грн</option>
                  <option value="USD">$</option>
                  <option value="EUR">€</option>
                </select>
              </div>
              <ProfileVisibilityControl
                v-model="profile.show_intro_price"
                control-id="intro-price"
                field-label="Ознайомча вартість"
                :has-value="hasIntroPrice"
                hidden-warning="Ознайомча вартість заповнена, але не показується клієнтам."
              />
            </div>
            <div class="field offer-settings">
              <span class="field-label">Парна консультація</span>
              <div class="field-help">
                Покажіть окрему пропозицію для парної консультації на публічному профілі.
              </div>
              <div class="field-row">
                <label class="field field--compact" for="coupleSessionPrice">
                  <span class="field-label">Вартість</span>
                  <input
                    id="coupleSessionPrice"
                    v-model="profile.couple_session_price"
                    class="input"
                    type="text"
                    inputmode="decimal"
                    pattern="^[0-9]*([.,][0-9]{0,2})?$"
                    placeholder="1800"
                    @input="onCouplePriceInput"
                  />
                </label>
                <label class="field field--compact" for="coupleSessionCurrency">
                  <span class="field-label">Валюта</span>
                  <select id="coupleSessionCurrency" v-model="profile.couple_session_price_currency" class="input input--select">
                    <option value="UAH">грн</option>
                    <option value="USD">$</option>
                    <option value="EUR">€</option>
                  </select>
                </label>
                <label class="field field--compact" for="coupleSessionDuration">
                  <span class="field-label">Тривалість</span>
                  <select id="coupleSessionDuration" v-model.number="profile.couple_session_duration_minutes" class="input input--select">
                    <option v-for="option in standardDurationOptions" :key="option" :value="option">
                      {{ option }} хв
                    </option>
                  </select>
                </label>
              </div>
              <div class="field-help">
                Парна консультація з’явиться на публічному профілі після вказання ціни та тривалості.
              </div>
              <ProfileVisibilityControl
                v-model="profile.couple_session_enabled"
                control-id="couple-session"
                field-label="Парна консультація"
                visible-label="Пропонувати клієнтам"
                hidden-label="Не пропонувати"
                visible-status="Парна консультація доступна клієнтам"
                hidden-status="Парна консультація не пропонується клієнтам"
                :has-value="isCoupleOfferConfigured"
                :available="isCoupleOfferConfigured"
                unavailable-text="Спочатку вкажіть додатну вартість і тривалість парної консультації."
                hidden-warning="Парна консультація налаштована, але не пропонується клієнтам."
              />
              <div v-if="showCoupleAvailabilityHelper" class="field-help">
                Щоб клієнти могли обрати час для парної консультації, додайте вікна відповідного часу для запису в розкладі.
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="panel" data-readiness-key="photo" @focusin="trackProfileSectionOpened('media')">
        <div class="panel__header">
          <div>
            <h2 class="panel__title">Фото та відео</h2>
            <p class="panel__hint">Додайте фото профілю та, за бажанням, коротку відеовізитку.</p>
          </div>
        </div>
        <div class="media-preview media-preview--side" style="margin-top: 12px;">
          <div
            class="media-card"
            data-testid="media-card-photo"
            role="button"
            tabindex="0"
            @click="triggerPhotoSelect"
            @keydown.enter.prevent="triggerPhotoSelect"
            @keydown.space.prevent="triggerPhotoSelect"
          >
            <div class="media-title">Фото профілю</div>
            <div class="media-hint">JPG, PNG, WEBP • до 5 МБ</div>
            <div class="media-frame">
              <button
                v-if="photoPreviewUrl || profile.photo_url"
                class="media-remove-btn"
                :class="{ 'is-visible': photoDeleteHoverVisible }"
                data-testid="remove-photo-button"
                type="button"
                :disabled="photoDeleting || photoUploading"
                aria-label="Видалити фото профілю"
                @click.stop="onDeletePhoto"
              >
                ×
              </button>
              <img
                v-if="photoPreviewUrl || profile.photo_url"
                :src="photoPreviewUrl || profile.photo_url"
                alt="Фото профілю"
                @mouseenter="photoDeleteHoverVisible = true"
                @mouseleave="photoDeleteHoverVisible = false"
                @focus="photoDeleteHoverVisible = true"
                @blur="photoDeleteHoverVisible = false"
              />
              <div v-else class="media-empty">Фото ще не завантажено</div>
            </div>
            <div class="media-status" v-if="photoUploading">Завантаження фото...</div>
            <div class="media-status" v-if="photoDeleting">Видалення фото...</div>
            <div class="media-status media-status--error" v-if="photoMediaError">{{ photoMediaError }}</div>
            <button
              class="btn btn--ghost btn--sm"
              type="button"
              @click.stop="triggerPhotoSelect"
            >
              Змінити фото
            </button>
            <input
              ref="photoInput"
              class="input input--file is-hidden"
              type="file"
              accept="image/*"
              @change="onPhotoSelected"
            />
            <div class="field-help">Завантажене фото відображається у публічному профілі після успішного збереження файла.</div>
          </div>
          <div
            class="media-card"
            data-testid="media-card-video"
            role="button"
            tabindex="0"
            @click="triggerVideoSelect"
            @keydown.enter.prevent="triggerVideoSelect"
            @keydown.space.prevent="triggerVideoSelect"
          >
            <div class="media-title">Відеовізитка</div>
            <div class="media-hint">MP4, MOV, WEBM • до 1 хв • до 100 МБ</div>
            <div class="media-hint media-hint--note">
              Рекомендовано: знімати у 720p або 1080p, з хорошим освітленням і чітким звуком.
            </div>
            <div class="media-frame">
              <button
                v-if="videoPreviewUrl || profile.video_url"
                class="media-remove-btn"
                :class="{ 'is-visible': videoDeleteHoverVisible }"
                data-testid="remove-video-button"
                type="button"
                :disabled="videoDeleting || videoUploading"
                aria-label="Видалити відео профілю"
                @click.stop="onDeleteVideo"
              >
                ×
              </button>
              <video
                v-if="videoPreviewUrl || profile.video_url"
                :src="videoPreviewUrl || profile.video_url"
                preload="metadata"
                controls
                @click.stop
                @mouseenter="videoDeleteHoverVisible = true"
                @mouseleave="videoDeleteHoverVisible = false"
                @focus="videoDeleteHoverVisible = true"
                @blur="videoDeleteHoverVisible = false"
              ></video>
              <div v-else class="media-empty">Відеовізитку ще не завантажено</div>
            </div>
            <div class="media-status" v-if="videoUploading">Завантаження відео...</div>
            <div class="media-status" v-if="videoDeleting">Видалення відео...</div>
            <div class="media-status media-status--error" v-if="videoMediaError">{{ videoMediaError }}</div>
            <button
              class="btn btn--ghost btn--sm"
              type="button"
              @click.stop="triggerVideoSelect"
            >
              {{ videoPreviewUrl || profile.video_url ? 'Змінити відеовізитку' : 'Додати відеовізитку' }}
            </button>
            <input
              ref="videoInput"
              class="input input--file is-hidden"
              type="file"
              accept="video/*"
              @change="onVideoSelected"
            />
            <div class="field-help">Завантажена відеовізитка відображається у публічному профілі після успішного збереження файла.</div>
          </div>
        </div>
      </section>

      <section class="panel" @focusin="trackProfileSectionOpened('public_sections')">
        <div class="panel__header">
          <div>
            <h2 class="panel__title">Секції публічного профілю</h2>
            <p class="panel__hint">
              Заповнені секції відображаються у публічному профілі. Щоб прибрати секцію, очистьте її вміст.
            </p>
          </div>
        </div>
        <div class="form" style="margin-top: 12px;">
          <label class="field" for="specialistBookingRulesText">
            <span class="field-label">Умови спеціаліста перед записом</span>
            <textarea
              id="specialistBookingRulesText"
              v-model="profile.setting_text"
              class="input"
              rows="4"
              placeholder="Опишіть індивідуальні умови перед записом, які клієнт має побачити."
            ></textarea>
          </label>
          <div class="field-help">
            Клієнт бачить ці умови перед записом. Якщо оновити умови, клієнта попросять підтвердити нову версію повторно.
          </div>
        </div>
        <div class="details-stack">
          <details class="details" open data-readiness-key="about">
            <summary>Про мене</summary>
            <label class="field">
              <span id="publicProfileSummaryLabel" class="field-label">Коротке професійне представлення</span>
              <textarea
                id="publicProfileSummary"
                v-model="profile.public_profile_summary"
                class="input"
                rows="3"
                aria-labelledby="publicProfileSummaryLabel"
                aria-describedby="publicProfileSummaryCounter publicProfileSummaryNotice"
                :aria-invalid="Boolean(summaryError)"
                placeholder="Наприклад: Психологиня, гештальт-психотерапевтка. Працюю з дорослими, які переживають тривогу, життєві кризи або труднощі у стосунках."
              ></textarea>
              <div id="publicProfileSummaryCounter" class="field-help">{{ summaryLength }} / 160</div>
              <div id="publicProfileSummaryNotice" :class="summaryError ? 'field-error' : 'field-help'" aria-live="polite">
                {{ summaryError || (isUnchangedLegacySummary ? 'Збережений опис перевищує новий ліміт. Його можна залишити без змін; після редагування — не більше 160 символів.' : 'Не більше 160 символів.') }}
              </div>
              <div class="field-help">У 1–2 реченнях напишіть, хто ви як спеціаліст, з ким працюєте та що є важливим у вашому підході. Цей текст клієнт побачить одразу під вашим ім’ям.</div>
            </label>
            <div class="field">
              <label for="bioAbout">Про мене</label>
              <textarea
                id="bioAbout"
                v-model="profile.bio_about"
                class="input"
                rows="4"
                placeholder="Докладніший опис вашого досвіду, підходу, освіти або формату роботи."
              ></textarea>
              <div class="field-help">Докладніший опис вашого досвіду, підходу, освіти або формату роботи.</div>
            </div>
          </details>
          <details class="details">
            <summary>Формат роботи</summary>
            <div class="field">
              <label for="bioWork">Формат роботи</label>
              <textarea
                id="bioWork"
                v-model="profile.bio_work"
                class="input"
                rows="4"
                placeholder="Опишіть, як проходить консультація і чого очікувати від процесу роботи."
              ></textarea>
              <div class="field-help">Опишіть, як проходить консультація і чого очікувати від процесу роботи.</div>
            </div>
          </details>
          <details class="details">
            <summary>Спеціальності та підходи</summary>
            <div class="field">
              <label for="bioApproach">Спеціальності та підходи</label>
              <textarea
                id="bioApproach"
                v-model="profile.bio_approach"
                class="input"
                rows="4"
                placeholder="Ваші спеціальності та підходи, які бачить клієнт у верхній частині профілю."
              ></textarea>
              <div class="field-help">
                Показуються у верхній частині публічного профілю як ваші професійні орієнтири.
              </div>
            </div>
          </details>
          <details
            class="details"
            :class="{ 'field--attention': profileFocusAttentionKey === 'request_groups' }"
            data-readiness-key="request_groups"
          >
            <summary>Основні запити</summary>
            <div class="quick-suggestions" data-testid="request-group-options">
              <div class="quick-suggestions__title">Теми, з якими ви працюєте</div>
              <div class="quick-suggestions__chips">
                <button
                  v-for="option in requestGroupOptions"
                  :key="`request-group-${option.value}`"
                  type="button"
                  class="quick-suggestion-chip"
                  :class="{ 'is-selected': isRequestGroupSelected(option.value) }"
                  :aria-pressed="isRequestGroupSelected(option.value)"
                  data-testid="request-group-chip"
                  @click="toggleRequestGroup(option.value)"
                >
                  {{ option.label }}
                </button>
              </div>
              <div class="field-help">
                Ці категорії використовуються для пошуку спеціалістів. Нижче можна описати запити своїми словами.
              </div>
            </div>
            <div class="field">
              <label for="bioForWhom">Опис запитів своїми словами</label>
              <textarea
                id="bioForWhom"
                v-model="profile.bio_for_whom"
                class="input"
                rows="4"
                placeholder="Теми, з якими до вас звертаються клієнти."
                data-testid="main-requests-textarea"
              ></textarea>
            </div>
          </details>
          <details class="details">
            <summary>Межі роботи</summary>
            <div class="field">
              <label for="bioOther">Межі роботи</label>
              <textarea
                id="bioOther"
                v-model="profile.bio_other"
                class="input"
                rows="4"
                placeholder="Теми або запити, з якими ви не працюєте."
                data-testid="work-boundaries-textarea"
              ></textarea>
              <div class="field-help">
                Оберіть готові приклади або вкажіть теми й запити, з якими ви не працюєте.
              </div>
            </div>
            <div class="quick-suggestions" data-testid="work-boundaries-suggestions">
              <div class="quick-suggestions__title">Швидко додати приклади</div>
              <div class="quick-suggestions__tabs" role="tablist" aria-label="Категорії прикладів для Меж роботи">
                <button
                  v-for="category in profileSuggestionCategories"
                  :key="`work-boundaries-${category.key}`"
                  type="button"
                  class="quick-suggestions__tab"
                  :class="{ 'is-active': activeWorkBoundariesSuggestionCategory === category.key }"
                  :data-testid="`work-boundaries-category-tab-${category.key}`"
                  @click="setWorkBoundariesSuggestionCategory(category.key)"
                >
                  {{ category.label }}
                </button>
              </div>
              <div class="quick-suggestions__chips">
                <button
                  v-for="suggestion in workBoundarySuggestions"
                  :key="`work-boundaries-suggestion-${suggestion}`"
                  type="button"
                  class="quick-suggestion-chip"
                  :class="{ 'is-selected': isSuggestionSelected('bio_other', suggestion) }"
                  :disabled="isSuggestionSelected('bio_other', suggestion)"
                  data-testid="work-boundaries-suggestion-chip"
                  @click="appendSuggestionToField('bio_other', suggestion)"
                >
                  {{ suggestion }}
                </button>
              </div>
            </div>
          </details>
          <details class="details">
            <summary>Освіта і професійний розвиток</summary>
            <label class="field">
              <div class="field-head">
                <span>Коротко про підготовку</span>
              </div>
              <textarea
                v-model="profile.education_summary"
                class="input"
                rows="3"
                placeholder="Коротко опишіть вашу базову підготовку та професійний фокус."
              ></textarea>
              <div class="field-help">
                Цей текст показується в секції «Освіта і професійний розвиток» у публічному профілі.
              </div>
            </label>
            <label class="field">
              <div class="field-head">
                <span>Базова освіта / програми</span>
              </div>
              <textarea
                v-model="educationItemsText"
                class="input"
                rows="4"
                placeholder="Кожен пункт з нового рядка: магістратура, спеціалізація, довгі програми."
                data-testid="education-items-textarea"
              ></textarea>
            </label>
            <label class="field">
              <div class="field-head">
                <span>Курси та професійний розвиток</span>
              </div>
              <textarea
                v-model="professionalDevelopmentItemsText"
                class="input"
                rows="4"
                placeholder="Кожен пункт з нового рядка: курси, супервізії, сертифікації, інтенсиви."
                data-testid="professional-development-items-textarea"
              ></textarea>
            </label>
          </details>
        </div>
      </section>

      <section class="panel" data-readiness-key="first_contact" @focusin="trackProfileSectionOpened('contacts')">
        <div class="panel__header">
          <div>
            <h2 class="panel__title">Контакти</h2>
            <p class="panel__hint">Заповніть те, що готові показати, і налаштуйте видимість біля кожного контакту.</p>
          </div>
        </div>
        <div class="form" style="margin-top: 12px;">
          <div class="field">
            <label for="contactEmail">Email для зв'язку</label>
            <input
              id="contactEmail"
              v-model="profile.contact_email"
              class="input"
              type="email"
              placeholder="hello@example.com"
              :aria-describedby="visibilityDescriptionIds('contact-email', hasContactEmailValue && !profile.show_email)"
            />
              <ProfileVisibilityControl
                v-model="profile.show_email"
                control-id="contact-email"
                field-label="Email для зв'язку"
                :has-value="hasContactEmailValue"
                :available="hasContactEmailValue"
                unavailable-text="Спочатку заповніть email, щоб налаштувати його видимість."
                hidden-warning="Email заповнений, але не показується клієнтам."
              />
          </div>
          <div class="field">
            <label for="contactPhone">Телефон для зв'язку</label>
            <input
              id="contactPhone"
              v-model="profile.contact_phone"
              class="input"
              type="text"
              placeholder="+380"
              :aria-describedby="visibilityDescriptionIds('contact-phone', hasContactPhoneValue && !profile.show_phone)"
            />
              <ProfileVisibilityControl
                v-model="profile.show_phone"
                control-id="contact-phone"
                field-label="Телефон для зв'язку"
                :has-value="hasContactPhoneValue"
                :available="hasContactPhoneValue"
                unavailable-text="Спочатку заповніть телефон, щоб налаштувати його видимість."
                hidden-warning="Телефон заповнений, але не показується клієнтам."
              />
          </div>
          <button
            v-if="!showSecondaryPhoneField"
            class="btn btn--ghost btn--sm secondary-phone-add"
            type="button"
            :disabled="saving"
            @click="activateSecondaryPhone"
          >
            Додати ще один номер
          </button>
          <div v-else class="secondary-phone-block">
            <div class="field">
              <label for="secondaryPhone">Додатковий телефон</label>
              <input
                id="secondaryPhone"
                v-model="profile.secondary_phone"
                class="input"
                type="text"
                placeholder="+380"
                data-testid="secondary-phone-input"
                :aria-invalid="Boolean(secondaryPhoneError)"
                aria-describedby="secondary-phone-help secondary-phone-error secondary-phone-visibility-status secondary-phone-visibility-warning"
              />
              <ProfileVisibilityControl
                :model-value="Boolean(profile.show_secondary_phone)"
                control-id="secondary-phone"
                field-label="Додатковий телефон"
                :has-value="hasSecondaryPhoneValue"
                :available="hasSecondaryPhoneValue"
                unavailable-text="Спочатку додайте додатковий номер, щоб налаштувати його видимість."
                hidden-warning="Додатковий телефон заповнений, але не показується клієнтам."
                @update:model-value="profile.show_secondary_phone = $event"
              />
            </div>
            <p id="secondary-phone-help" class="field-help">
              Додайте другий номер, якщо використовуєте окремий телефон для запису або зв’язку з клієнтами.
            </p>
            <p
              v-if="secondaryPhoneError"
              id="secondary-phone-error"
              class="field-error"
              role="alert"
            >
              {{ secondaryPhoneError }}
            </p>
            <button
              class="btn btn--ghost btn--sm secondary-phone-remove"
              type="button"
              :disabled="saving"
              @click="removeSecondaryPhone"
            >
              Прибрати додатковий номер
            </button>
          </div>
          <div class="field-row">
            <div class="field field--half">
              <label for="contactMessenger">Messenger / Signal</label>
              <input
                id="contactMessenger"
                v-model="profile.messenger"
                class="input"
                type="text"
                placeholder="username або посилання"
                :aria-describedby="visibilityDescriptionIds('contact-messenger', hasMessengerValue && !profile.show_messenger)"
              />
              <ProfileVisibilityControl
                v-model="profile.show_messenger"
                control-id="contact-messenger"
                field-label="Messenger / Signal"
                :has-value="hasMessengerValue"
                :available="hasMessengerValue"
                unavailable-text="Спочатку заповніть Messenger / Signal, щоб налаштувати його видимість."
                hidden-warning="Messenger / Signal заповнений, але не показується клієнтам."
              />
            </div>
            <div class="field field--half">
              <label for="contactTelegram">Telegram</label>
              <input
                id="contactTelegram"
                v-model="profile.telegram"
                class="input"
                type="text"
                placeholder="@username або посилання"
                :aria-describedby="visibilityDescriptionIds('contact-telegram', hasTelegramValue && !profile.show_telegram)"
              />
              <ProfileVisibilityControl
                v-model="profile.show_telegram"
                control-id="contact-telegram"
                field-label="Telegram"
                :has-value="hasTelegramValue"
                :available="hasTelegramValue"
                unavailable-text="Спочатку заповніть Telegram, щоб налаштувати його видимість."
                hidden-warning="Telegram заповнений, але не показується клієнтам."
              />
            </div>
          </div>
          <div class="field-row">
            <div class="field field--half">
              <label for="contactViber">Viber</label>
              <input
                id="contactViber"
                v-model="profile.viber"
                class="input"
                type="text"
                placeholder="номер телефону"
                :aria-describedby="visibilityDescriptionIds('contact-viber', hasViberValue && !profile.show_viber)"
              />
              <ProfileVisibilityControl
                v-model="profile.show_viber"
                control-id="contact-viber"
                field-label="Viber"
                :has-value="hasViberValue"
                :available="hasViberValue"
                unavailable-text="Спочатку заповніть Viber, щоб налаштувати його видимість."
                hidden-warning="Viber заповнений, але не показується клієнтам."
              />
            </div>
            <div class="field field--half">
              <label for="contactWhatsapp">WhatsApp</label>
              <input
                id="contactWhatsapp"
                v-model="profile.whatsapp"
                class="input"
                type="text"
                placeholder="номер телефону"
                :aria-describedby="visibilityDescriptionIds('contact-whatsapp', hasWhatsappValue && !profile.show_whatsapp)"
              />
              <ProfileVisibilityControl
                v-model="profile.show_whatsapp"
                control-id="contact-whatsapp"
                field-label="WhatsApp"
                :has-value="hasWhatsappValue"
                :available="hasWhatsappValue"
                unavailable-text="Спочатку заповніть WhatsApp, щоб налаштувати його видимість."
                hidden-warning="WhatsApp заповнений, але не показується клієнтам."
              />
            </div>
          </div>
        </div>
      </section>

      <section class="panel" @focusin="trackProfileSectionOpened('documents')">
        <div class="panel__header">
          <div>
            <h2 class="panel__title">Документи та сертифікати</h2>
            <p class="panel__hint">
              Додайте дипломи, сертифікати або інші професійні документи. Завантажений файл відображається у публічному профілі; щоб прибрати його, видаліть документ.
            </p>
          </div>
        </div>

        <div class="documents-uploader">
          <div class="documents-uploader__grid">
            <label class="field">
              Назва документа
              <input
                v-model="newDocumentTitle"
                class="input"
                type="text"
                placeholder="Напр. Сертифікат CBT"
              />
            </label>
            <label class="field">
              Тип
              <select v-model="newDocumentKind" class="input input--select">
                <option v-for="kind in documentKindOptions" :key="kind.value" :value="kind.value">
                  {{ kind.label }}
                </option>
              </select>
            </label>
          </div>

          <div
            class="documents-upload-area"
            :class="{
              'documents-upload-area--active': documentDragActive,
              'documents-upload-area--disabled': documentUploading,
            }"
            @dragenter.prevent="documentDragActive = true"
            @dragover.prevent="documentDragActive = true"
            @dragleave.prevent="documentDragActive = false"
            @drop.prevent="onDocumentDrop"
          >
            <input
              ref="documentFileInput"
              class="documents-file-input"
              type="file"
              :accept="DOCUMENT_ACCEPT"
              :disabled="documentUploading"
              aria-label="Обрати файл документа"
              @change="onDocumentFileSelected"
            />
            <button class="btn btn--ghost" type="button" :disabled="documentUploading" @click="triggerDocumentSelect">
              Обрати файл
            </button>
            <div class="documents-upload-area__copy">
              <span class="muted">або перетягніть його сюди</span>
              <span class="muted">JPG, PNG або PDF, до 10 МБ.</span>
              <strong v-if="!newDocumentFile">Файл ще не вибрано</strong>
            </div>
          </div>

          <article v-if="newDocumentFile" class="documents-pending-card">
            <div class="documents-preview documents-preview--pending">
              <img
                v-if="isDocumentImage(newDocumentFile.type, newDocumentFile.name)"
                :src="pendingDocumentPreviewUrl"
                :alt="newDocumentFile.name"
              />
              <a
                v-else-if="isDocumentPdf(newDocumentFile.type, newDocumentFile.name)"
                class="documents-preview__pdf"
                :href="pendingDocumentPreviewUrl"
                target="_blank"
                rel="noopener noreferrer"
              >
                Переглянути PDF
              </a>
              <span v-else class="documents-preview__file">Файл</span>
            </div>
            <div class="documents-pending-card__content">
              <div>
                <strong>{{ newDocumentFile.name }}</strong>
                <div class="documents-meta-line">
                  <span>{{ documentTypeLabel(newDocumentFile.type, newDocumentFile.name) }}</span>
                  <span>{{ formatDocumentSize(newDocumentFile.size) }}</span>
                  <span>Показується у публічному профілі</span>
                </div>
              </div>
              <input
                :value="newDocumentFile.name"
                class="input is-hidden"
                type="text"
                readonly
                aria-hidden="true"
              />
              <div class="documents-uploader__actions">
                <button class="btn btn--ghost" type="button" :disabled="documentUploading" @click="triggerDocumentSelect">
                  Змінити файл
                </button>
                <button class="btn btn--ghost" type="button" :disabled="documentUploading" @click="clearPendingDocumentFile">
                  Прибрати
                </button>
                <button
                  class="btn"
                  type="button"
                  :disabled="documentUploading || !newDocumentTitle.trim() || !newDocumentFile"
                  @click="onUploadDocument"
                >
                  {{ documentUploading ? 'Завантажуємо…' : 'Завантажити документ' }}
                </button>
              </div>
            </div>
          </article>
        </div>

        <div v-if="documentsNotice" class="muted" aria-live="polite">{{ documentsNotice }}</div>
        <div v-if="documentsError" class="form-error" aria-live="assertive">{{ documentsError }}</div>
        <div v-if="documentsLoading" class="muted">Завантаження документів...</div>
        <div v-else-if="!documents.length" class="documents-empty">
          Документи ще не додані. Завантажте перший файл, щоб клієнти могли ознайомитися з вашим професійним профілем.
        </div>
        <div v-else class="documents-list">
          <article v-for="document in documents" :key="document.id" class="documents-item">
            <div class="documents-item__header">
              <div class="documents-item__meta">
                <span class="documents-kind">{{ documentKindLabel(document.document_kind) }}</span>
              </div>
              <a
                v-if="document.file_url"
                class="btn btn--ghost"
                :href="document.file_url"
                target="_blank"
                rel="noopener noreferrer"
              >
                {{ isDocumentPdf(document.mime_type, documentFileName(document)) ? 'Переглянути PDF' : 'Відкрити файл' }}
              </a>
            </div>

            <div class="documents-item__body">
              <div class="documents-preview">
                <img
                  v-if="document.file_url && isDocumentImage(document.mime_type, documentFileName(document)) && !documentImageFailed(document.id)"
                  :src="document.file_url"
                  :alt="documentFileName(document)"
                  @error="onDocumentImageError(document.id)"
                />
                <a
                  v-else-if="document.file_url && isDocumentPdf(document.mime_type, documentFileName(document))"
                  class="documents-preview__pdf"
                  :href="document.file_url"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Переглянути PDF
                </a>
                <span v-else-if="document.file_url" class="documents-preview__file">Файл</span>
                <span v-else class="documents-preview__missing">Перегляд файла тимчасово недоступний.</span>
              </div>
              <div class="documents-item__details">
                <strong>{{ documentFileName(document) }}</strong>
                <div class="documents-meta-line">
                  <span>{{ documentKindLabel(document.document_kind) }}</span>
                  <span v-if="document.original_filename">{{ document.original_filename }}</span>
                  <span v-if="document.mime_type || document.original_filename">{{ documentTypeLabel(document.mime_type, document.original_filename || document.title) }}</span>
                  <span v-if="formatDocumentSize(document.file_size)">{{ formatDocumentSize(document.file_size) }}</span>
                </div>
              </div>
            </div>

            <div class="documents-item__grid">
              <label class="field">
                Назва
                <input v-model="document.title" class="input" type="text" />
              </label>
            </div>

            <div class="documents-item__actions">
              <button
                class="btn btn--ghost"
                type="button"
                :disabled="updatingDocumentId === document.id || deletingDocumentId === document.id"
                @click="onUpdateDocument(document)"
              >
                {{ updatingDocumentId === document.id ? 'Збереження...' : 'Зберегти' }}
              </button>
              <button
                class="btn btn--danger"
                type="button"
                :disabled="updatingDocumentId === document.id || deletingDocumentId === document.id"
                @click="requestDeleteDocument(document)"
              >
                {{ deletingDocumentId === document.id ? 'Видалення...' : 'Видалити' }}
              </button>
            </div>
          </article>
        </div>
      </section>

      <section class="panel panel--final-check" data-testid="profile-final-public-check">
        <div class="panel__header">
          <div>
            <h2 class="panel__title">Перевірте публічний профіль</h2>
            <p class="panel__hint">
              Відкрийте реальний публічний профіль, щоб перевірити, як його бачать клієнти.
            </p>
          </div>
        </div>
        <div
          v-if="hiddenFilledItems.length"
          class="profile-summary-card__hidden-data"
          data-testid="hidden-filled-final-check"
        >
          <span class="profile-summary-card__missing-label">Заповнені, але приховані дані</span>
          <ul>
            <li v-for="item in hiddenFilledItems" :key="item.key">{{ item.label }}</li>
          </ul>
        </div>
        <p
          v-if="profile.public_booking_mode === 'direct_booking' && !profile.show_public_availability"
          class="final-check-note final-check-note--warning"
          data-testid="availability-hidden-final-check"
        >
          Вільні вікна приховані від клієнтів: для прямого запису клієнти не бачитимуть доступні години.
        </p>
        <div class="final-check-actions">
          <a
            v-if="isPublicProfilePublished"
            class="btn"
            :href="publicUrl"
            target="_blank"
            rel="noopener noreferrer"
            data-testid="open-public-profile-final-link"
          >
            Відкрити публічний профіль
          </a>
        </div>
        <div v-if="isPublicProfilePublished" class="muted final-check-note">
          Профіль відкриється у новій вкладці.
        </div>
        <div v-else class="muted final-check-note">
          Публічний профіль ще не опубліковано. Увімкніть його, щоб відкрити сторінку для клієнтів.
        </div>
      </section>

      <StickySaveBar
        v-if="isDirty"
        data-testid="profile-sticky-save-bar"
        :message="stickySaveMessage"
        :error="Boolean(error)"
        :saving="saving"
        primary-label="Зберегти зміни"
        @cancel="onCancelChanges"
        @save="onSave"
      />

      <div class="profile-footer">
        <button v-if="!isDirty" class="btn btn--primary" type="submit" :disabled="saving">
          {{ saving ? 'Збереження...' : 'Зберегти зміни' }}
        </button>
        <div v-if="success" class="profile-save-feedback profile-save-feedback--success" role="status">
          {{ success }}
        </div>
      </div>

    </form>

    <ConfirmModal
      :open="showDisablePublicProfileConfirm"
      title="Зняти сторінку з публікації?"
      message="Сторінка перестане відкриватися за прямим посиланням і більше не відображатиметься в пошуку Pro Consult."
      confirm-text="Зняти з публікації"
      cancel-text="Скасувати"
      tone="danger"
      @confirm="confirmDisablePublicProfile"
      @cancel="showDisablePublicProfileConfirm = false"
    />

    <ConfirmModal
      :open="Boolean(documentPendingDelete)"
      title="Видалити документ?"
      message="Документ буде прибрано з вашого кабінету та публічного профілю, якщо він там показувався."
      confirm-text="Видалити документ"
      cancel-text="Скасувати"
      tone="danger"
      @confirm="confirmDeleteDocument"
      @cancel="documentPendingDelete = null"
    />

    <PublicProfileShare v-if="profileShareUiV2" v-model:open="profileShareDialogOpen"
      :canonical-url="canonicalProfileShareUrl" :name="profile.public_display_name || profile.display_name || 'Спеціаліст'"
      :anchor="profileShareButtonRef" @shared="trackProfileShare" />
    <ShareDialog v-else
      :open="profileShareDialogOpen"
      :canonical-url="canonicalProfileShareUrl"
      :title="profileShareTitle"
      heading="Поділитися профілем"
      copy-label="Копіювати посилання"
      @close="closeProfileShareDialog"
      @shared="trackProfileShare"
    />

    <div v-if="cropperOpen" class="cropper-overlay">
      <div class="cropper-modal">
        <div class="cropper-header">
          <div class="cropper-title">Обрізка фото</div>
          <button class="btn btn--ghost btn--sm" type="button" @click="closeCropper">
            Скасувати
          </button>
        </div>
        <div class="cropper-body">
          <Cropper
            ref="cropperRef"
            class="cropper"
            :src="cropperSrc"
            :stencil-props="{ aspectRatio: 1 }"
            :auto-zoom="true"
          />
        </div>
        <div class="cropper-actions">
          <button class="btn btn--ghost" type="button" @click="closeCropper">
            Скасувати
          </button>
          <button class="btn" type="button" :disabled="cropSaving" @click="applyCrop">
            {{ cropSaving ? 'Збереження...' : 'Зберегти фото' }}
          </button>
        </div>
      </div>
    </div>

  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import { Cropper } from 'vue-advanced-cropper'
import {
  createProfileDocument,
  deleteProfileDocument,
  fetchSpecialistProfile,
  fetchProfileDocuments,
  updateProfileDocument,
  updateSpecialistProfile,
  uploadProfilePhoto,
  uploadProfileVideo,
  type PublicProfileReadiness,
  type PublicProfileReadinessItem,
  type SpecialistProfileDocument,
  type SpecialistProfile,
  type SpecialistProfileRequestGroup,
} from '../lib/api'
import ConfirmModal from '../components/ConfirmModal.vue'
import ProfileVisibilityControl from '../components/ProfileVisibilityControl.vue'
import ShareDialog from '../components/ShareDialog.vue'
import PublicProfileShare from '../components/public-profile/PublicProfileShare.vue'
import { isUiV2 } from '../lib/uiVersion'
import { canonicalPublicProfileShareUrl as buildProfileShareUrl } from '../lib/publicProfileSharing'
import { productAnalytics, type ProductAnalyticsProperties } from '../lib/productAnalytics'
import StickySaveBar from '../components/StickySaveBar.vue'
import { useDirtySnapshot } from '../composables/useDirtySnapshot'
import {
  profileSuggestionCategories,
  profileSuggestionCategoryKeywords,
  profileSuggestionPresets,
  type SuggestionCategoryKey,
} from '../constants/profileSuggestionPresets'
import {
  normalizeProfessionalFocus,
  professionalFocusOptions,
  type ProfessionalFocus,
} from '../constants/professionalFocus'
import { getSpecializationPresets } from '../constants/specializationPresets'
import { useAuthStore } from '../stores/auth'
import { emailVerificationRequiredMessage } from '../lib/emailVerification'

const loading = ref(true)
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const profileLoaded = ref(false)
const saving = ref(false)
const error = ref('')
const success = ref('')
const copyStatus = ref('')
const profileShareDialogOpen = ref(false)
const profileShareUiV2 = computed(() => isUiV2())
const profileShareButtonRef = ref<HTMLButtonElement | null>(null)
const showDisablePublicProfileConfirm = ref(false)
const secondaryPhoneExpanded = ref(false)
const secondaryPhoneServerError = ref('')
const slugEditOpen = ref(false)
const slugDraft = ref('')
const slugSaving = ref(false)
const slugError = ref('')
const photoUploading = ref(false)
const videoUploading = ref(false)
const photoPreviewUrl = ref('')
const videoPreviewUrl = ref('')
const photoInput = ref<HTMLInputElement | null>(null)
const videoInput = ref<HTMLInputElement | null>(null)
const cropperOpen = ref(false)
const cropperSrc = ref('')
const cropperRef = ref<any>(null)
const cropSaving = ref(false)
const cropFileName = ref('profile-photo.jpg')
const photoDeleteHoverVisible = ref(false)
const videoDeleteHoverVisible = ref(false)
const photoDeleting = ref(false)
const videoDeleting = ref(false)
const photoMediaError = ref('')
const videoMediaError = ref('')
const documents = ref<SpecialistProfileDocument[]>([])
const documentsLoading = ref(false)
const documentsError = ref('')
const documentsNotice = ref('')
const documentUploading = ref(false)
const updatingDocumentId = ref<number | null>(null)
const deletingDocumentId = ref<number | null>(null)
const documentFileInput = ref<HTMLInputElement | null>(null)
const pendingDocumentPreviewUrl = ref('')
const documentDragActive = ref(false)
const documentImageErrorIds = ref<Set<number>>(new Set())
const documentPendingDelete = ref<SpecialistProfileDocument | null>(null)
const newDocumentTitle = ref('')
const newDocumentKind = ref('CERTIFICATE')
const newDocumentFile = ref<File | null>(null)
const PROFILE_SAVE_SUCCESS_MESSAGE = 'Зміни збережено'
const PROFILE_SAVE_ERROR_MESSAGE = 'Не вдалося зберегти зміни. Спробуйте ще раз.'
const PROFILE_UNSAVED_CHANGES_MESSAGE = 'У вас є незбережені зміни. Вийти без збереження?'
const MAX_PHOTO_BYTES = 5 * 1024 * 1024
const MAX_VIDEO_BYTES = 100 * 1024 * 1024
const ALLOWED_PHOTO_MIME = new Set(['image/jpeg', 'image/png', 'image/webp'])
const ALLOWED_PHOTO_EXT = new Set(['jpg', 'jpeg', 'png', 'webp'])
const ALLOWED_VIDEO_MIME = new Set(['video/mp4', 'video/quicktime', 'video/webm'])
const ALLOWED_VIDEO_EXT = new Set(['mp4', 'mov', 'webm'])
const DOCUMENT_MAX_BYTES = 10 * 1024 * 1024
const DOCUMENT_ACCEPT = '.jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf'
const ALLOWED_DOCUMENT_MIME = new Set(['image/jpeg', 'image/png', 'application/pdf'])
const ALLOWED_DOCUMENT_EXT = new Set(['jpg', 'jpeg', 'png', 'pdf'])
const DOCUMENT_UNSUPPORTED_MESSAGE = 'Підтримуються лише файли JPG, PNG або PDF.'
const DOCUMENT_OVERSIZED_MESSAGE = 'Файл перевищує максимальний розмір 10 МБ.'
const languageOptions = [
  'Українська',
  'Російська',
  'English',
  'Polski',
  'Deutsch',
  'Français',
  'Español',
  'Italiano',
  'Português',
  'Čeština',
  'Slovenčina',
]

const experienceLabel = (value: number) => {
  if (value === 0) return 'до року'
  if (value === 1) return '1 рік'
  if (value >= 2 && value <= 4) return `${value} роки`
  return `${value} років`
}

const experienceOptions = Array.from({ length: 31 }, (_, value) => ({
  value,
  label: experienceLabel(value),
}))
const standardDurationOptions = [30, 40, 50, 60, 75, 90]

const requestGroupOptions: Array<{ value: SpecialistProfileRequestGroup; label: string }> = [
  { value: 'emotional_state', label: 'Емоційний стан' },
  { value: 'relationships_family', label: 'Стосунки та сім’я' },
  { value: 'self_esteem_change', label: 'Самооцінка та особисті зміни' },
  { value: 'work_career_burnout', label: 'Робота, кар’єра та вигорання' },
  { value: 'loss_life_changes', label: 'Втрата та життєві зміни' },
  { value: 'professional_development', label: 'Професійний розвиток і навчання' },
]
const requestGroupCodes = new Set<SpecialistProfileRequestGroup>(
  requestGroupOptions.map((option) => option.value)
)

const languageInput = ref('')
const languageList = ref<string[]>([])
const specializationInput = ref('')
const specializationList = ref<string[]>([])
const showOtherSpecialization = ref(false)
const otherSpecializationInput = ref('')
const disallowedLanguages = new Set<string>()
const requestGroups = ref<SpecialistProfileRequestGroup[]>([])
const selectedWorkBoundariesSuggestionCategory = ref<SuggestionCategoryKey | null>(null)
const educationItemsText = ref('')
const professionalDevelopmentItemsText = ref('')

function toStringList(value: unknown): string[] {
  if (!value) return []
  if (Array.isArray(value)) {
    return Array.from(
      new Set(
        value
          .map((item) => String(item || '').trim())
          .filter(Boolean)
      )
    )
  }
  return String(value)
    .split(/\r?\n|[,;]+/)
    .map((item) => item.trim())
    .filter(Boolean)
}

function normalizeRequestGroups(value: unknown): SpecialistProfileRequestGroup[] {
  return toStringList(value).filter(
    (code): code is SpecialistProfileRequestGroup =>
      requestGroupCodes.has(code as SpecialistProfileRequestGroup)
  )
}

function isRequestGroupSelected(code: SpecialistProfileRequestGroup): boolean {
  return requestGroups.value.includes(code)
}

function toggleRequestGroup(code: SpecialistProfileRequestGroup) {
  requestGroups.value = requestGroups.value.includes(code)
    ? requestGroups.value.filter((value) => value !== code)
    : [...requestGroups.value, code]
}

function listToMultilineText(value: unknown): string {
  const list = toStringList(value)
  return list.join('\n')
}

function multilineTextToList(value: string): string[] {
  return Array.from(
    new Set(
      String(value || '')
        .replace(/\r/g, '\n')
        .split('\n')
        .map((line) => line.replace(/^[\s•*–—-]+/, '').trim())
        .filter(Boolean)
    )
  )
}

function normalizeDocumentKind(value: string | null | undefined): string {
  const normalized = String(value ?? '').trim().toUpperCase()
  if (!normalized) return 'OTHER'
  if (normalized === 'LICENSE') return 'LICENCE'
  return normalized
}

const documentKindOptions = [
  { value: 'CERTIFICATE', label: 'Сертифікат' },
  { value: 'DIPLOMA', label: 'Диплом' },
  { value: 'LICENCE', label: 'Ліцензія' },
  { value: 'OTHER', label: 'Інший документ' },
]

function getCreateApiDocumentKind(kind: string): string | undefined {
  const normalized = normalizeDocumentKind(kind)
  if (normalized === 'LICENCE') return 'OTHER'
  if (normalized === 'OTHER') return 'OTHER'
  return normalized || undefined
}

function isInvalidDocumentKindError(err: unknown): boolean {
  const data = (err as { response?: { data?: unknown } })?.response?.data
  if (!data || typeof data !== 'object' || !('document_kind' in data)) return false
  const message = (data as { document_kind?: unknown }).document_kind
  if (Array.isArray(message)) {
    return message.some((item) => String(item).toLowerCase().includes('valid choice'))
  }
  return String(message ?? '').toLowerCase().includes('valid choice')
}

async function createDocumentWithKindFallback(payload: {
  file: File
  title: string
  document_kind: string
}) {
  const apiKind = getCreateApiDocumentKind(payload.document_kind)
  try {
    return await createProfileDocument({
      file: payload.file,
      title: payload.title,
      document_kind: apiKind,
    })
  } catch (err) {
    if (!isInvalidDocumentKindError(err)) {
      throw err
    }
    return await createProfileDocument({
      file: payload.file,
      title: payload.title,
    })
  }
}

function setPreviewUrl(target: { value: string }, file?: File | null) {
  if (target.value) {
    URL.revokeObjectURL(target.value)
  }
  target.value = file ? URL.createObjectURL(file) : ''
}

function triggerPhotoSelect() {
  photoInput.value?.click()
}

function triggerVideoSelect() {
  videoInput.value?.click()
}

function openCropper(file: File) {
  if (cropperSrc.value) {
    URL.revokeObjectURL(cropperSrc.value)
  }
  cropperSrc.value = URL.createObjectURL(file)
  cropFileName.value = file.name || 'profile-photo.jpg'
  cropperOpen.value = true
}

function closeCropper() {
  cropperOpen.value = false
  if (cropperSrc.value) {
    URL.revokeObjectURL(cropperSrc.value)
  }
  cropperSrc.value = ''
  cropFileName.value = 'profile-photo.jpg'
}

function getCroppedFile(): Promise<File> {
  const result = cropperRef.value?.getResult?.()
  const canvas = result?.canvas
  if (!canvas) {
    return Promise.reject(new Error('Cropper not ready'))
  }
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob: Blob | null) => {
        if (!blob) {
          reject(new Error('Не вдалося обрізати фото'))
          return
        }
        resolve(
          new File([blob], cropFileName.value || 'profile-photo.jpg', {
            type: blob.type || 'image/jpeg',
          })
        )
      },
      'image/jpeg',
      0.92
    )
  })
}

async function applyCrop() {
  cropSaving.value = true
  photoUploading.value = true
  error.value = ''
  try {
    const file = await getCroppedFile()
    setPreviewUrl(photoPreviewUrl, file)
    const data = await uploadProfilePhoto(file)
    closeCropper()
    if (data && typeof data === 'object') {
      Object.assign(profile, normalizeProfile(data))
      setPreviewUrl(photoPreviewUrl, null)
    }
    success.value = 'Фото завантажено.'
  } catch (err) {
    error.value = getApiErrorMessage(err, 'Не вдалося завантажити фото')
  } finally {
    cropSaving.value = false
    photoUploading.value = false
  }
}

function getApiErrorMessage(err: unknown, fallback: string) {
  if (err && typeof err === 'object') {
    const status = (err as { response?: { status?: number } }).response?.status
    if (status === 401) {
      return 'Сесія завершилась. Увійдіть знову.'
    }
    const data = (err as { response?: { data?: unknown } }).response?.data
    if (data && typeof data === 'object' && 'detail' in data) {
      const detail = (data as { detail?: string }).detail
      if (detail) return detail
    }
    if (typeof data === 'string' && data.trim()) {
      const text = data.trim()
      if (text.startsWith('<!DOCTYPE') || text.startsWith('<html')) {
        return 'Помилка сервера. Спробуйте пізніше.'
      }
      return text
    }
    if (data && typeof data === 'object') {
      const [field, messages] = Object.entries(data as Record<string, unknown>)[0] || []
      if (field && Array.isArray(messages) && messages[0]) {
        return `${field}: ${messages[0]}`
      }
      if (field && typeof messages === 'string') {
        return `${field}: ${messages}`
      }
    }
    const message = (err as { message?: string }).message
    if (message) return message
  }
  return fallback
}

function fieldErrorMessage(payload: unknown, fieldName: string): string {
  if (!payload || typeof payload !== 'object') return ''
  const value = (payload as Record<string, unknown>)[fieldName]
  if (Array.isArray(value) && value[0]) return String(value[0])
  if (typeof value === 'string') return value
  return ''
}

function normalizedPhoneValue(value: string | null | undefined): string | null {
  const raw = String(value || '').trim()
  if (!raw) return null
  if ((raw.match(/\+/g) || []).length > 1 || (raw.includes('+') && !raw.startsWith('+'))) {
    return null
  }
  for (const char of raw) {
    if (/\d/.test(char) || char === '+' || char === ' ' || char === '-' || char === '(' || char === ')') {
      continue
    }
    return null
  }
  const compact = raw.replace(/[^\d+]/g, '')
  if (!compact || compact === '+') return null
  if ((compact.match(/\+/g) || []).length > 1 || (compact.includes('+') && !compact.startsWith('+'))) {
    return null
  }
  const digits = compact.startsWith('+') ? compact.slice(1) : compact
  if (digits.length < 8 || digits.length > 15) return null
  return compact
}

function duplicatePhoneValue(value: string | null | undefined): string | null {
  const normalized = normalizedPhoneValue(value)
  if (!normalized) return null
  const digits = normalized.replace(/^\+/, '')
  if (digits.length === 10 && digits.startsWith('0')) {
    return `380${digits.slice(1)}`
  }
  return digits
}

function documentKindLabel(kind: string): string {
  const normalized = normalizeDocumentKind(kind)
  const option = documentKindOptions.find((item) => item.value === normalized)
  if (option) return option.label
  return normalized || 'Документ'
}

function documentExtension(fileName: string | null | undefined): string {
  const match = String(fileName || '')
    .trim()
    .toLowerCase()
    .match(/\.([a-z0-9]+)$/)
  return match?.[1] || ''
}

function documentFileName(document: SpecialistProfileDocument): string {
  return (
    String(document.original_filename || '').trim() ||
    String(document.title || '').trim() ||
    'Документ'
  )
}

function isDocumentImage(mimeType?: string | null, fileName?: string | null): boolean {
  const mime = String(mimeType || '').toLowerCase()
  const ext = documentExtension(fileName)
  return mime.startsWith('image/') || ext === 'jpg' || ext === 'jpeg' || ext === 'png'
}

function isDocumentPdf(mimeType?: string | null, fileName?: string | null): boolean {
  return String(mimeType || '').toLowerCase() === 'application/pdf' || documentExtension(fileName) === 'pdf'
}

function documentTypeLabel(mimeType?: string | null, fileName?: string | null): string {
  const mime = String(mimeType || '').toLowerCase()
  const ext = documentExtension(fileName)
  if (mime === 'application/pdf' || ext === 'pdf') return 'PDF'
  if (mime === 'image/jpeg' || ext === 'jpg' || ext === 'jpeg') return 'JPG'
  if (mime === 'image/png' || ext === 'png') return 'PNG'
  return 'Файл'
}

function formatDocumentSize(bytes?: number | null): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) return ''
  if (bytes < 1024) return `${bytes} Б`
  const kilobytes = bytes / 1024
  if (kilobytes < 1024) return `${kilobytes.toFixed(kilobytes >= 10 ? 0 : 1)} КБ`
  const megabytes = kilobytes / 1024
  return `${megabytes.toFixed(megabytes >= 10 ? 0 : 1)} МБ`
}

function validateDocumentFile(file: File): string {
  if (file.size > DOCUMENT_MAX_BYTES) return DOCUMENT_OVERSIZED_MESSAGE
  const ext = documentExtension(file.name)
  if (!ALLOWED_DOCUMENT_EXT.has(ext)) return DOCUMENT_UNSUPPORTED_MESSAGE
  const mime = String(file.type || '').toLowerCase()
  if (mime && !ALLOWED_DOCUMENT_MIME.has(mime)) return DOCUMENT_UNSUPPORTED_MESSAGE
  return ''
}

function clearDocumentFileInput() {
  if (documentFileInput.value) {
    documentFileInput.value.value = ''
  }
}

function setPendingDocumentFile(file: File | null) {
  if (pendingDocumentPreviewUrl.value) {
    URL.revokeObjectURL(pendingDocumentPreviewUrl.value)
  }
  pendingDocumentPreviewUrl.value = file ? URL.createObjectURL(file) : ''
  newDocumentFile.value = file
  if (file && !newDocumentTitle.value.trim()) {
    const fileNameWithoutExt = file.name.replace(/\.[^.]+$/, '').trim()
    if (fileNameWithoutExt) {
      newDocumentTitle.value = fileNameWithoutExt
    }
  }
}

function clearPendingDocumentFile() {
  setPendingDocumentFile(null)
  clearDocumentFileInput()
}

function selectPendingDocumentFile(file: File | null) {
  documentsNotice.value = ''
  documentsError.value = ''
  if (!file) {
    clearPendingDocumentFile()
    return
  }
  const validationError = validateDocumentFile(file)
  if (validationError) {
    clearPendingDocumentFile()
    documentsError.value = validationError
    return
  }
  setPendingDocumentFile(file)
}

function triggerDocumentSelect() {
  if (documentUploading.value) return
  documentFileInput.value?.click()
}

function documentImageFailed(documentId: number): boolean {
  return documentImageErrorIds.value.has(documentId)
}

function onDocumentImageError(documentId: number) {
  const next = new Set(documentImageErrorIds.value)
  next.add(documentId)
  documentImageErrorIds.value = next
}

function onDocumentDrop(event: DragEvent) {
  documentDragActive.value = false
  if (documentUploading.value) return
  selectPendingDocumentFile(event.dataTransfer?.files?.[0] || null)
}

function normalizeDocument(document: SpecialistProfileDocument): SpecialistProfileDocument {
  const parsedSortOrder = Number(document.sort_order)
  return {
    ...document,
    title: (document.title || '').trim() || 'Без назви',
    file_url: document.file_url || null,
    mime_type: document.mime_type || null,
    original_filename: document.original_filename || null,
    file_size: typeof document.file_size === 'number' ? document.file_size : null,
    document_kind: normalizeDocumentKind(document.document_kind),
    is_public: Boolean(document.is_public),
    sort_order: Number.isFinite(parsedSortOrder) ? Math.max(0, Math.trunc(parsedSortOrder)) : 0,
    uploaded_at: document.uploaded_at || '',
    source: document.source || '',
  }
}

function sortProfileDocuments(list: SpecialistProfileDocument[]): SpecialistProfileDocument[] {
  return [...list].sort((a, b) => {
    const aTime = new Date(a.uploaded_at || '').getTime()
    const bTime = new Date(b.uploaded_at || '').getTime()
    if (aTime !== bTime) return bTime - aTime
    return b.id - a.id
  })
}

function resetDocumentForm() {
  newDocumentTitle.value = ''
  newDocumentKind.value = 'CERTIFICATE'
  clearPendingDocumentFile()
}

function onDocumentFileSelected(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0] || null
  selectPendingDocumentFile(file)
}

async function onUploadDocument() {
  const normalizedTitle = String(newDocumentTitle.value ?? '').trim()
  if (!newDocumentFile.value || !normalizedTitle) {
    documentsError.value = 'Додайте назву та файл документа.'
    return
  }
  const validationError = validateDocumentFile(newDocumentFile.value)
  if (validationError) {
    documentsError.value = validationError
    return
  }
  documentUploading.value = true
  documentsError.value = ''
  documentsNotice.value = ''
  try {
    const selectedKind = normalizeDocumentKind(newDocumentKind.value)
    const created = await createDocumentWithKindFallback({
      file: newDocumentFile.value,
      title: normalizedTitle,
      document_kind: selectedKind,
    })
    documents.value = sortProfileDocuments([...documents.value, normalizeDocument(created)])
    const savedKind = normalizeDocumentKind(created.document_kind)
    documentsNotice.value =
      savedKind === selectedKind
        ? 'Документ завантажено.'
        : 'Документ завантажено. Тип документа автоматично узгоджено з API.'
    resetDocumentForm()
  } catch (err) {
    documentsError.value = getApiErrorMessage(err, 'Не вдалося завантажити документ. Спробуйте ще раз.')
  } finally {
    documentUploading.value = false
  }
}

async function onUpdateDocument(document: SpecialistProfileDocument) {
  updatingDocumentId.value = document.id
  documentsError.value = ''
  documentsNotice.value = ''
  try {
    const updated = await updateProfileDocument(document.id, {
      title: String(document.title ?? '').trim(),
    })
    documents.value = sortProfileDocuments(
      documents.value.map((item) => (item.id === document.id ? normalizeDocument(updated) : item))
    )
    documentsNotice.value = 'Документ оновлено.'
  } catch (err) {
    documentsError.value = getApiErrorMessage(err, 'Не вдалося оновити документ.')
  } finally {
    updatingDocumentId.value = null
  }
}

function requestDeleteDocument(document: SpecialistProfileDocument) {
  documentPendingDelete.value = document
}

async function onDeleteDocument(documentId: number) {
  deletingDocumentId.value = documentId
  documentsError.value = ''
  documentsNotice.value = ''
  try {
    await deleteProfileDocument(documentId)
    documents.value = documents.value.filter((item) => item.id !== documentId)
    documentsNotice.value = 'Документ видалено.'
    if (documentPendingDelete.value?.id === documentId) {
      documentPendingDelete.value = null
    }
  } catch (err) {
    documentsError.value = getApiErrorMessage(err, 'Не вдалося видалити документ. Спробуйте ще раз.')
  } finally {
    deletingDocumentId.value = null
  }
}

async function confirmDeleteDocument() {
  const document = documentPendingDelete.value
  if (!document || deletingDocumentId.value) return
  await onDeleteDocument(document.id)
}

function normalizeDecimal(value: string | number | null | undefined): string | null {
  if (value === null || value === undefined) return null
  const normalized = String(value).trim().replace(',', '.')
  if (!normalized) return null
  if (normalized === '.') return null
  return normalized.endsWith('.') ? normalized.slice(0, -1) || null : normalized
}

function sanitizeNumericInput(value: string): string {
  const normalized = value.replace(',', '.').replace(/[^\d.]/g, '')
  const firstDotIndex = normalized.indexOf('.')
  if (firstDotIndex < 0) return normalized

  const integerPartRaw = normalized.slice(0, firstDotIndex)
  const fractionalRaw = normalized.slice(firstDotIndex + 1).replace(/\./g, '')
  const integerPart = integerPartRaw || '0'
  const fractionalPart = fractionalRaw.slice(0, 2)
  if (!fractionalRaw && normalized.endsWith('.')) {
    return `${integerPart}.`
  }
  return fractionalPart ? `${integerPart}.${fractionalPart}` : integerPart
}

function onPriceInput(event: Event) {
  const target = event.target as HTMLInputElement
  const next = sanitizeNumericInput(target.value)
  profile.price = next
  if (target.value !== next) {
    target.value = next
  }
}

function onIntroPriceInput(event: Event) {
  const target = event.target as HTMLInputElement
  const next = sanitizeNumericInput(target.value)
  profile.intro_price = next
  if (target.value !== next) {
    target.value = next
  }
}

function onCouplePriceInput(event: Event) {
  const target = event.target as HTMLInputElement
  const next = sanitizeNumericInput(target.value)
  profile.couple_session_price = next
  if (target.value !== next) {
    target.value = next
  }
}

function isPositiveDecimalValue(value: string | number | null | undefined): boolean {
  const normalized = normalizeDecimal(value)
  if (!normalized) return false
  const numeric = Number(normalized)
  return Number.isFinite(numeric) && numeric > 0
}

function hasTextValue(value: unknown): boolean {
  return String(value ?? '').trim().length > 0
}

function hasDecimalValue(value: string | number | null | undefined): boolean {
  return normalizeDecimal(value) !== null
}

function visibilityDescriptionIds(controlId: string, showWarning: boolean): string {
  const statusId = `${controlId}-visibility-status`
  return showWarning ? `${statusId} ${controlId}-visibility-warning` : statusId
}

const hasLocationValue = computed(() => hasTextValue(profile.location))
const hasStandardPrice = computed(() => hasDecimalValue(profile.price))
const hasIntroPrice = computed(() => hasDecimalValue(profile.intro_price))
const isCoupleOfferConfigured = computed(
  () =>
    isPositiveDecimalValue(profile.couple_session_price) &&
    Number(profile.couple_session_duration_minutes || 0) > 0
)
const hasContactEmailValue = computed(() => hasTextValue(profile.contact_email))
const hasContactPhoneValue = computed(() => hasTextValue(profile.contact_phone))
const hasSecondaryPhoneValue = computed(() => hasTextValue(profile.secondary_phone))
const hasMessengerValue = computed(() => hasTextValue(profile.messenger))
const hasTelegramValue = computed(() => hasTextValue(profile.telegram))
const hasViberValue = computed(() => hasTextValue(profile.viber))
const hasWhatsappValue = computed(() => hasTextValue(profile.whatsapp))

type HiddenFilledItem = {
  key: string
  label: string
}

const hiddenFilledItems = computed<HiddenFilledItem[]>(() => {
  const items: Array<HiddenFilledItem & { hidden: boolean }> = [
    { key: 'price', label: 'Основна вартість', hidden: hasStandardPrice.value && !profile.show_price },
    {
      key: 'intro-price',
      label: 'Ознайомча вартість',
      hidden: hasIntroPrice.value && !profile.show_intro_price,
    },
    { key: 'location', label: 'Локація', hidden: hasLocationValue.value && !profile.show_location },
    {
      key: 'contact-email',
      label: 'Email для зв’язку',
      hidden: hasContactEmailValue.value && !profile.show_email,
    },
    {
      key: 'contact-phone',
      label: 'Телефон для зв’язку',
      hidden: hasContactPhoneValue.value && !profile.show_phone,
    },
    {
      key: 'secondary-phone',
      label: 'Додатковий телефон',
      hidden: hasSecondaryPhoneValue.value && !profile.show_secondary_phone,
    },
    {
      key: 'messenger',
      label: 'Messenger / Signal',
      hidden: hasMessengerValue.value && !profile.show_messenger,
    },
    { key: 'telegram', label: 'Telegram', hidden: hasTelegramValue.value && !profile.show_telegram },
    { key: 'viber', label: 'Viber', hidden: hasViberValue.value && !profile.show_viber },
    { key: 'whatsapp', label: 'WhatsApp', hidden: hasWhatsappValue.value && !profile.show_whatsapp },
  ]
  return items.filter((item) => item.hidden).map(({ key, label }) => ({ key, label }))
})

function buildProfilePayload() {
  const publicDisplayName = (profile.public_display_name || '').trim()
  return {
    public_visibility_contract_version: 2,
    public_profile_enabled: profile.public_profile_enabled,
    is_search_visible: profile.is_search_visible,
    public_display_name: publicDisplayName,
    display_name: publicDisplayName,
    professional_focus: normalizeProfessionalFocus(profile.professional_focus),
    // Omit unchanged legacy text so backend normalization cannot rewrite it.
    ...(isUnchangedLegacySummary.value
      ? {}
      : { public_profile_summary: profile.public_profile_summary || '' }),
    setting_text: (profile.setting_text || '').trim(),
    bio_about: profile.bio_about,
    bio_work: profile.bio_work,
    bio_approach: profile.bio_approach,
    bio_for_whom: profile.bio_for_whom,
    request_groups: [...requestGroups.value],
    bio_other: profile.bio_other,
    education_summary: (profile.education_summary || '').trim(),
    education_items: multilineTextToList(educationItemsText.value),
    professional_development_items: multilineTextToList(professionalDevelopmentItemsText.value),
    public_booking_mode: profile.public_booking_mode || 'request_only',
    show_public_availability: profile.show_public_availability,
    public_booking_slot_policy: profile.public_booking_slot_policy || 'single_hold',
    offers_online: profile.offers_online,
    offers_offline: profile.offers_offline,
    offline_location: profile.offers_offline ? profile.offline_location.trim() : '',
    experience_years: profile.experience_years,
    specializations: specializationList.value,
    languages: languageList.value,
    location: profile.location,
    price: normalizeDecimal(profile.price),
    price_currency: profile.price_currency || 'UAH',
    standard_session_duration_minutes: profile.standard_session_duration_minutes,
    intro_duration_minutes: profile.intro_duration_minutes,
    intro_price: normalizeDecimal(profile.intro_price),
    intro_price_currency: profile.intro_price_currency || 'UAH',
    couple_session_enabled: profile.couple_session_enabled,
    couple_session_price: normalizeDecimal(profile.couple_session_price),
    couple_session_price_currency: profile.couple_session_price_currency || 'UAH',
    couple_session_duration_minutes: profile.couple_session_duration_minutes || 50,
    contact_email: profile.contact_email,
    contact_phone: profile.contact_phone,
    secondary_phone: profile.secondary_phone || '',
    messenger: profile.messenger,
    telegram: profile.telegram,
    viber: profile.viber,
    whatsapp: profile.whatsapp,
    show_email: profile.show_email,
    show_phone: profile.show_phone,
    show_secondary_phone: Boolean(profile.secondary_phone?.trim()) && profile.show_secondary_phone,
    show_messenger: profile.show_messenger,
    show_telegram: profile.show_telegram,
    show_viber: profile.show_viber,
    show_whatsapp: profile.show_whatsapp,
    show_price: profile.show_price,
    show_intro_price: profile.show_intro_price,
    show_location: profile.show_location,
  }
}

const profile = reactive<SpecialistProfile>({
  id: 0,
  public_profile_enabled: false,
  is_search_visible: false,
  public_profile_readiness: null,
  profile_notice: null,
  slug: '',
  public_profile_path: '',
  public_profile_url: '',
  public_slug: '',
  last_slug_rotated_at: null,
  public_booking_mode: 'request_only',
  show_public_availability: false,
  public_booking_slot_policy: 'single_hold',
  offers_online: true,
  offers_offline: false,
  offline_location: '',
  professional_focus: null,
  display_name: '',
  public_display_name: '',
  public_profile_summary: '',
  setting_text: '',
  bio_about: '',
  bio_work: '',
  bio_approach: '',
  bio_for_whom: '',
  request_groups: [],
  bio_other: '',
  education_summary: '',
  education_items: [],
  professional_development_items: [],
  show_bio_about: true,
  show_bio_work: true,
  show_bio_approach: true,
  show_bio_for_whom: true,
  show_bio_other: true,
  specializations: '',
  languages: '',
  location: '',
  experience_years: 0,
  price: '',
  price_currency: 'UAH',
  standard_session_duration_minutes: 50,
  intro_duration_minutes: 30,
  intro_price: '',
  intro_price_currency: 'UAH',
  couple_session_enabled: false,
  couple_session_price: '',
  couple_session_price_currency: 'UAH',
  couple_session_duration_minutes: 50,
  contact_email: '',
  contact_phone: '',
  secondary_phone: '',
  messenger: '',
  telegram: '',
  viber: '',
  whatsapp: '',
  photo_url: '',
  video_url: '',
  show_email: false,
  show_phone: false,
  show_secondary_phone: false,
  show_messenger: false,
  show_telegram: false,
  show_viber: false,
  show_whatsapp: false,
  show_video: false,
  show_price: false,
  show_intro_price: false,
  show_location: false,
  show_photo: false,
})

const showSecondaryPhoneField = computed(() => {
  return secondaryPhoneExpanded.value || Boolean(profile.secondary_phone?.trim())
})

const secondaryPhoneClientError = computed(() => {
  const secondaryPhone = profile.secondary_phone?.trim() || ''
  if (!secondaryPhone) return ''
  if (!normalizedPhoneValue(secondaryPhone)) {
    return 'Введіть коректний додатковий номер телефону.'
  }
  const primaryDuplicateValue = duplicatePhoneValue(profile.contact_phone)
  const secondaryDuplicateValue = duplicatePhoneValue(secondaryPhone)
  if (
    primaryDuplicateValue &&
    secondaryDuplicateValue &&
    primaryDuplicateValue === secondaryDuplicateValue
  ) {
    return 'Додатковий номер збігається з основним.'
  }
  return ''
})

const secondaryPhoneError = computed(() => {
  return secondaryPhoneServerError.value || secondaryPhoneClientError.value
})

watch(
  () => [profile.contact_phone, profile.secondary_phone],
  () => {
    secondaryPhoneServerError.value = ''
  }
)

function activateSecondaryPhone() {
  secondaryPhoneExpanded.value = true
  secondaryPhoneServerError.value = ''
}

function removeSecondaryPhone() {
  profile.secondary_phone = ''
  profile.show_secondary_phone = false
  secondaryPhoneExpanded.value = false
  secondaryPhoneServerError.value = ''
}

const showCoupleAvailabilityHelper = computed(
  () =>
    profile.couple_session_enabled &&
    profile.public_booking_mode === 'direct_booking' &&
    profile.show_public_availability === true
)

function normalizePublicProfilePath(value: string | null | undefined): string {
  const raw = String(value || '').trim()
  if (!raw) return ''
  if (/^https?:\/\//i.test(raw)) {
    try {
      const parsed = new URL(raw)
      return parsed.pathname || ''
    } catch {
      return ''
    }
  }
  return raw.startsWith('/') ? raw : `/${raw}`
}

function normalizePublicProfileUrl(value: string | null | undefined): string {
  return String(value || '').trim()
}

function extractCanonicalSlug(pathOrUrl: string | null | undefined): string {
  const path = normalizePublicProfilePath(pathOrUrl)
  if (!path) return ''
  const match = path.match(/^\/s\/([^/?#]+)/i)
  if (!match?.[1]) return ''
  return match[1].trim()
}

const resolvedSlug = computed(() => {
  const direct = String(profile.slug || '').trim()
  if (direct) return direct
  const fromPath = extractCanonicalSlug(profile.public_profile_path)
  if (fromPath) return fromPath
  return extractCanonicalSlug(profile.public_profile_url)
})

const publicPath = computed(() => {
  const fromPath = normalizePublicProfilePath(profile.public_profile_path)
  if (fromPath) return fromPath
  const fromUrl = normalizePublicProfilePath(profile.public_profile_url)
  if (fromUrl) return fromUrl
  if (!resolvedSlug.value) return ''
  return `/s/${resolvedSlug.value}`
})

const publicUrl = computed(() => {
  const fromUrl = normalizePublicProfileUrl(profile.public_profile_url)
  if (fromUrl) return fromUrl
  if (!publicPath.value) return ''
  return `${window.location.origin}${publicPath.value}`
})
const publicCopyUrl = computed(() => buildProfileShareUrl(resolvedSlug.value))

const fallbackPublicProfileReadiness: PublicProfileReadiness = {
  is_ready: false,
  completed_count: 0,
  total_count: 6,
  missing_items: [],
  items: [],
}

const readinessLabelByKey: Record<string, string> = {
  display_name: 'Публічне ім’я',
  about: 'Опис',
  topics: 'Спеціалізації',
  work_format: 'Формат роботи',
  first_contact: 'Перший контакт',
  price_decision: 'Вартість консультації',
}

const publicProfileReadiness = computed<PublicProfileReadiness>(() => {
  return profile.public_profile_readiness || fallbackPublicProfileReadiness
})

const firstMissingProfileReadinessItem = computed(() =>
  publicProfileReadiness.value.items.find((item) => !item.complete)
)

const firstMissingProfileReadinessKey = computed(() => {
  const fromItems = firstMissingProfileReadinessItem.value?.key
  return fromItems || publicProfileReadiness.value.missing_items[0] || ''
})

const firstMissingProfileReadinessMessage = computed(() =>
  firstMissingProfileReadinessItem.value?.message?.trim() || ''
)

const missingProfileReadinessItems = computed<PublicProfileReadinessItem[]>(() => {
  const fromItems = publicProfileReadiness.value.items
    .filter((item) => !item.complete)
  if (fromItems.length) return fromItems
  return publicProfileReadiness.value.missing_items.map((key) => ({
    key,
    label: readinessLabelByKey[key] || key,
    complete: false,
  }))
})

const missingProfileReadinessLabels = computed(() =>
  missingProfileReadinessItems.value.map((item) => item.label || readinessLabelByKey[item.key] || item.key)
)

const publicProfileReadinessCountText = computed(
  () => `${publicProfileReadiness.value.completed_count} з ${publicProfileReadiness.value.total_count}`
)

const publicProfileReadinessHelper = computed(() => {
  if (persistedPublicProfileEnabled.value && !publicProfileReadiness.value.is_ready) {
    const missing = missingProfileReadinessItems.value
    if (
      profile.public_booking_mode === 'direct_booking' &&
      missing.length === 1 &&
      missing[0]?.key === 'first_contact' &&
      missing[0]?.reason === 'no_future_slots'
    ) {
      return 'Профіль опубліковано. Наразі немає вільного часу для запису.'
    }
    return 'Профіль опубліковано. Перевірте незаповнені обов’язкові дані перед збереженням.'
  }
  return publicProfileReadiness.value.is_ready
    ? 'Усі обов’язкові дані заповнені.'
    : 'Заповніть обов’язкові дані, щоб опублікувати профіль.'
})

const canChangeSearchVisibility = computed(() =>
  Boolean(
    profile.public_profile_enabled &&
      (profile.is_search_visible || publicProfileReadiness.value.is_ready)
  )
)

const persistedPublicProfileEnabled = ref(false)
const persistedSearchVisible = ref(false)
const isEmailUnverified = computed(
  () => (auth.me?.user ?? auth.user)?.email_verification_state === 'unverified'
)
const openedProfileAnalyticsSections = new Set<string>()
const profileSetupOpened = ref(false)
const publicationCtaViewed = ref(false)
const searchVisibilityCtaViewed = ref(false)

type ProfileAnalyticsSnapshot = {
  publicProfileEnabled: boolean
  searchVisible: boolean
  readiness: PublicProfileReadiness
}

const readinessAnalyticsItemByKey: Record<string, string> = {
  display_name: 'public_name',
  about: 'short_description',
  topics: 'topics',
  work_format: 'work_format',
  price_decision: 'base_price',
  first_contact: 'first_contact_mode',
}

function trackProfileSectionOpened(section: ProductAnalyticsProperties['section']) {
  if (openedProfileAnalyticsSections.has(section)) return
  openedProfileAnalyticsSections.add(section)
  productAnalytics.capture('profile_section_opened', { section })
}

function profileAnalyticsSnapshot(): ProfileAnalyticsSnapshot {
  const readiness = publicProfileReadiness.value
  return {
    publicProfileEnabled: persistedPublicProfileEnabled.value,
    searchVisible: persistedSearchVisible.value,
    readiness: {
      ...readiness,
      items: readiness.items.map((item) => ({ ...item })),
    },
  }
}

function trackReadinessTransitions(
  previousReadiness: PublicProfileReadiness,
  nextReadiness: PublicProfileReadiness
) {
  const previousByKey = new Map(previousReadiness.items.map((item) => [item.key, item.complete]))
  for (const item of nextReadiness.items) {
    const analyticsItem = readinessAnalyticsItemByKey[item.key]
    if (analyticsItem && previousByKey.get(item.key) === false && item.complete) {
      productAnalytics.capture('readiness_item_completed', { item: analyticsItem })
    }
  }
  if (!previousReadiness.is_ready && nextReadiness.is_ready) {
    productAnalytics.capture('profile_became_ready')
  }
}

function trackProfileSaveTransitions(previous: ProfileAnalyticsSnapshot) {
  const nextReadiness = publicProfileReadiness.value
  trackReadinessTransitions(previous.readiness, nextReadiness)
  if (!previous.publicProfileEnabled && persistedPublicProfileEnabled.value) {
    productAnalytics.capture('profile_publish_succeeded')
  }
  if (previous.searchVisible !== persistedSearchVisible.value) {
    productAnalytics.capture(
      persistedSearchVisible.value ? 'search_visibility_enabled' : 'search_visibility_disabled'
    )
  }
  trackEligibleProfileCtaViews()
}

function trackEligibleProfileCtaViews() {
  if (publicProfileReadiness.value.is_ready && !persistedPublicProfileEnabled.value && !publicationCtaViewed.value) {
    publicationCtaViewed.value = true
    productAnalytics.capture('publish_cta_viewed')
  }
  if (publicProfileReadiness.value.is_ready && persistedPublicProfileEnabled.value && !searchVisibilityCtaViewed.value) {
    searchVisibilityCtaViewed.value = true
    productAnalytics.capture('search_visibility_cta_viewed')
  }
}

function trackInitialProfileAnalytics() {
  if (!profileSetupOpened.value) {
    profileSetupOpened.value = true
    productAnalytics.capture('profile_setup_opened')
  }
  trackEligibleProfileCtaViews()
}

function profilePublicationErrorCode(errorValue: unknown): ProductAnalyticsProperties['error_code'] {
  const response = (errorValue as { response?: { status?: number; data?: { code?: string } } })?.response
  if (response?.data?.code === 'PROFILE_NOT_READY') return 'not_ready'
  if (!response) return 'network'
  if (response.status && response.status >= 500) return 'server'
  if (response.status && response.status >= 400) return 'validation'
  return 'unknown'
}

function syncPersistedVisibilityStateFromSavedSnapshot() {
  const savedSnapshot = dirtySnapshot.getSavedSnapshot()
  persistedPublicProfileEnabled.value = Boolean(savedSnapshot?.public_profile_enabled)
  persistedSearchVisible.value = Boolean(savedSnapshot?.is_search_visible)
}

const isPendingPublication = computed(
  () => Boolean(profile.public_profile_enabled && !persistedPublicProfileEnabled.value)
)
const isPendingUnpublication = computed(
  () => Boolean(!profile.public_profile_enabled && persistedPublicProfileEnabled.value)
)
const showUnpublishAction = computed(
  () => Boolean(persistedPublicProfileEnabled.value && !isPendingUnpublication.value)
)
const isPendingSearchEnable = computed(
  () => Boolean(profile.is_search_visible && !persistedSearchVisible.value)
)
const isPendingSearchDisable = computed(
  () => Boolean(!profile.is_search_visible && persistedSearchVisible.value)
)

const searchVisibilityHelper = computed(() => {
  if (isPendingSearchEnable.value) {
    return 'Показ у пошуку буде ввімкнено після збереження.'
  }
  if (isPendingSearchDisable.value) {
    return 'Показ у пошуку буде вимкнено після збереження.'
  }
  if (persistedPublicProfileEnabled.value && persistedSearchVisible.value) {
    return 'Клієнти можуть знайти сторінку через пошук спеціалістів.'
  }
  if (persistedPublicProfileEnabled.value && !publicProfileReadiness.value.is_ready) {
    return 'Сторінка доступна за прямим посиланням. Показ у пошуку вимкнено.'
  }
  if (!publicProfileReadiness.value.is_ready) {
    return 'Пошук стане доступним після заповнення мінімально необхідної інформації та публікації сторінки.'
  }
  if (!profile.public_profile_enabled) {
    return 'Спочатку опублікуйте сторінку. Після цього можна окремо ввімкнути її показ у пошуку.'
  }
  if (!persistedPublicProfileEnabled.value) {
    return 'Спочатку опублікуйте сторінку. Після цього можна окремо ввімкнути її показ у пошуку.'
  }
  return persistedSearchVisible.value
    ? 'Клієнти можуть знайти сторінку через пошук спеціалістів.'
    : 'Сторінка залишається доступною за прямим посиланням, але не відображається в пошуку.'
})

function buildProfileNotReadyMessage(missingItems = missingProfileReadinessLabels.value): string {
  const missing = missingItems.length ? ` Не вистачає: ${missingItems.join(', ')}.` : ''
  return `Профіль поки не готовий для клієнтів. Заповніть мінімально необхідну інформацію для публікації.${missing}`
}

function readinessLabelsForKeys(keys: string[] | undefined): string[] {
  return (keys || []).map((key) => readinessLabelByKey[key] || key)
}

const slugPreviewPath = computed(() => {
  const nextSlug = slugDraft.value.trim() || resolvedSlug.value
  if (!nextSlug) return ''
  return `/s/${nextSlug}`
})

const isPublicProfilePublished = computed(() => Boolean(persistedPublicProfileEnabled.value && publicUrl.value))
const canonicalPublicProfileSlug = computed(() => String(profile.slug || '').trim())
const canonicalProfileShareUrl = computed(() =>
  buildProfileShareUrl(canonicalPublicProfileSlug.value)
)
const profileShareTitle = computed(() =>
  `${String(profile.public_display_name || profile.display_name || 'Спеціаліст').trim()} — Pro Consult`
)
const canSharePublicProfile = computed(() =>
  Boolean(
      profile.public_profile_enabled &&
      persistedPublicProfileEnabled.value &&
      canonicalPublicProfileSlug.value &&
      canonicalProfileShareUrl.value
  )
)

async function closeProfileShareDialog() {
  profileShareDialogOpen.value = false
  await nextTick()
  profileShareButtonRef.value?.focus()
}

function trackProfileShare(destination: ProductAnalyticsProperties['destination']) {
  productAnalytics.capture('share_profile_clicked', { destination })
}
const publicationStatusText = computed(() => {
  if (isPendingPublication.value) {
    return 'Сторінку буде опубліковано після збереження'
  }
  if (isPendingUnpublication.value) {
    return 'Сторінку буде знято з публікації після збереження'
  }
  return persistedPublicProfileEnabled.value ? 'Сторінка доступна за посиланням' : 'Сторінка не опублікована'
})
const publicationStatusHint = computed(() => {
  if (isPendingPublication.value) {
    return 'Збережіть зміни, щоб сторінка стала доступною клієнтам за прямим посиланням.'
  }
  if (isPendingUnpublication.value) {
    return 'До збереження сторінка ще доступна за прямим посиланням.'
  }
  return persistedPublicProfileEnabled.value
    ? 'Клієнти можуть переглядати сторінку за прямим посиланням.'
    : publicProfileReadiness.value.is_ready
      ? 'Після публікації клієнти зможуть відкрити сторінку за прямим посиланням.'
      : 'Сторінку ще не можна опублікувати. Заповніть мінімально необхідну інформацію.'
})
const publicationStatusDotClass = computed(() =>
  persistedPublicProfileEnabled.value ? 'profile-summary-card__dot--on' : 'profile-summary-card__dot--off'
)
const profilePrimaryActionKind = computed<'complete' | 'publish' | 'open' | 'pending'>(() => {
  if (!publicProfileReadiness.value.is_ready) return 'complete'
  if (isPendingPublication.value || isPendingUnpublication.value) return 'pending'
  if (!profile.public_profile_enabled) return 'publish'
  return publicUrl.value ? 'open' : 'publish'
})
const profilePrimaryActionLabel = computed(() =>
  profilePrimaryActionKind.value === 'complete'
    ? firstMissingProfileReadinessItem.value?.action_label?.trim() || 'Завершити профіль'
    : profilePrimaryActionKind.value === 'publish'
      ? 'Опублікувати сторінку'
      : 'Переглянути сторінку'
)
const showPublicProfileNotPublishedHint = computed(
  () => route.query.public_profile === 'unpublished' && !profile.public_profile_enabled
)

type SuggestionFieldKey = 'bio_other'

function normalizeSuggestionToken(value: string): string {
  return value
    .toLowerCase()
    .replace(/^[\s•*–—-]+/, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function getSuggestionSet(field: SuggestionFieldKey): Set<string> {
  return new Set(
    String(profile[field] || '')
      .split(/\r?\n/)
      .map((line) => normalizeSuggestionToken(line))
      .filter(Boolean)
  )
}

function isSuggestionSelected(field: SuggestionFieldKey, suggestion: string): boolean {
  return getSuggestionSet(field).has(normalizeSuggestionToken(suggestion))
}

function appendSuggestionToField(field: SuggestionFieldKey, suggestion: string) {
  if (isSuggestionSelected(field, suggestion)) return
  const line = `• ${suggestion}`
  const current = String(profile[field] || '').replace(/\s+$/, '')
  profile[field] = current ? `${current}\n${line}` : line
}

const preferredSuggestionCategory = computed<SuggestionCategoryKey>(() => {
  const normalizedSpecializations = specializationList.value.map((item) => item.toLowerCase())
  for (const category of profileSuggestionCategories) {
    if (category.key === 'general') continue
    const keywords = profileSuggestionCategoryKeywords[category.key]
    if (
      keywords.some((keyword) =>
        normalizedSpecializations.some((specialization) => specialization.includes(keyword))
      )
    ) {
      return category.key
    }
  }
  return 'general'
})

const activeWorkBoundariesSuggestionCategory = computed<SuggestionCategoryKey>(
  () => selectedWorkBoundariesSuggestionCategory.value || preferredSuggestionCategory.value
)

const workBoundarySuggestions = computed(
  () => profileSuggestionPresets.work_boundaries[activeWorkBoundariesSuggestionCategory.value]
)
const specializationPresetOptions = computed(() => getSpecializationPresets(profile.professional_focus))

function setWorkBoundariesSuggestionCategory(category: SuggestionCategoryKey) {
  selectedWorkBoundariesSuggestionCategory.value = category
}

function togglePublicProfileEnabled() {
  if (isEmailUnverified.value) {
    success.value = ''
    error.value = 'Спочатку підтвердьте email акаунта, щоб опублікувати профіль.'
    return
  }
  if (!profile.public_profile_enabled && !publicProfileReadiness.value.is_ready) {
    profile.is_search_visible = false
    success.value = ''
    error.value = buildProfileNotReadyMessage()
    return
  }
  if (!profile.public_profile_enabled) {
    productAnalytics.capture('publish_cta_clicked')
  }
  profile.public_profile_enabled = true
}

function confirmDisablePublicProfile() {
  profile.public_profile_enabled = false
  profile.is_search_visible = false
  showDisablePublicProfileConfirm.value = false
}

const profileFocusAttentionKey = ref('')
let profileFocusAttentionTimer: number | undefined

type ProfileReadinessAction =
  | { kind: 'focus'; targetKey: string }
  | { kind: 'route'; path: string; query: Record<string, string> }

const profileReadinessActions: Record<string, ProfileReadinessAction> = {
  display_name: { kind: 'focus', targetKey: 'display_name' },
  about: { kind: 'focus', targetKey: 'about' },
  topics: { kind: 'focus', targetKey: 'specializations' },
  specializations: { kind: 'focus', targetKey: 'specializations' },
  request_groups: { kind: 'focus', targetKey: 'request_groups' },
  work_format: { kind: 'focus', targetKey: 'work_format' },
  price: { kind: 'focus', targetKey: 'price_decision' },
  price_decision: { kind: 'focus', targetKey: 'price_decision' },
  first_contact: {
    kind: 'route',
    path: '/cabinet/slots',
    query: { tab: 'settings' },
  },
}

function readinessFocusTargetKey(key: string): string {
  const action = profileReadinessActions[key]
  return action?.kind === 'focus' ? action.targetKey : ''
}

function clearProfileFocusAttentionTimer() {
  if (profileFocusAttentionTimer) {
    window.clearTimeout(profileFocusAttentionTimer)
    profileFocusAttentionTimer = undefined
  }
}

function focusProfileReadinessTarget(rawKey: string, clearFocusQuery = false) {
  const key = readinessFocusTargetKey(rawKey)
  const target = key
    ? document.querySelector<HTMLElement>(`[data-readiness-key="${key}"]`)
    : document.querySelector<HTMLElement>('.form--profile-basics')
  const fallbackTarget = document.querySelector<HTMLElement>('.form--profile-basics')
  const element = target || fallbackTarget
  if (!element) return

  if (element.tagName === 'DETAILS') {
    ;(element as HTMLDetailsElement).open = true
  }

  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  element.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' })
  const focusTarget = element.matches('input, textarea, select, button')
    ? element
    : element.querySelector<HTMLElement>('input, textarea, select, button, [tabindex]:not([tabindex="-1"])')
  focusTarget?.focus({ preventScroll: true })
  profileFocusAttentionKey.value = key
  clearProfileFocusAttentionTimer()
  profileFocusAttentionTimer = window.setTimeout(() => {
    profileFocusAttentionKey.value = ''
    profileFocusAttentionTimer = undefined
  }, 2200)

  if (clearFocusQuery && route.query.focus) {
    const nextQuery = { ...route.query }
    delete nextQuery.focus
    void router.replace({ query: nextQuery })
  }
}

function scrollToFirstMissingProfileSection() {
  const actionRoute = firstMissingProfileReadinessItem.value?.action_route?.trim()
  if (actionRoute) {
    void router.push(actionRoute)
    return
  }

  const action = profileReadinessActions[firstMissingProfileReadinessKey.value]
  if (action?.kind === 'route') {
    void router.push({ path: action.path, query: action.query })
    return
  }

  focusProfileReadinessTarget(action?.kind === 'focus' ? action.targetKey : '')
}

function onProfileReadinessChipClick(item: PublicProfileReadinessItem) {
  const actionRoute = item.key === 'first_contact' ? item.action_route?.trim() : ''
  if (actionRoute) {
    void router.push(actionRoute)
    return
  }

  const action = profileReadinessActions[item.key]
  if (action?.kind === 'route') {
    void router.push({ path: action.path, query: action.query })
    return
  }

  focusProfileReadinessTarget(item.key)
}

function onProfilePrimaryAction() {
  if (profilePrimaryActionKind.value === 'complete') {
    scrollToFirstMissingProfileSection()
    return
  }
  if (profilePrimaryActionKind.value === 'publish') {
    togglePublicProfileEnabled()
  }
}

type ProfileFormSnapshot = {
  public_profile_enabled: boolean
  is_search_visible: boolean
  public_display_name: string
  professional_focus: ProfessionalFocus | null
  public_profile_summary: string
  setting_text: string
  bio_about: string
  bio_work: string
  bio_approach: string
  bio_for_whom: string
  request_groups: SpecialistProfileRequestGroup[]
  bio_other: string
  education_summary: string
  education_items_text: string
  professional_development_items_text: string
  public_booking_mode: 'request_only' | 'direct_booking'
  show_public_availability: boolean
  public_booking_slot_policy: 'single_hold' | 'parallel_requests'
  offers_online: boolean
  offers_offline: boolean
  offline_location: string
  experience_years: number
  specializations: string[]
  languages: string[]
  location: string
  price: string
  price_currency: string
  standard_session_duration_minutes: number
  intro_duration_minutes: number
  intro_price: string
  intro_price_currency: string
  couple_session_enabled: boolean
  couple_session_price: string
  couple_session_price_currency: string
  couple_session_duration_minutes: number
  contact_email: string
  contact_phone: string
  secondary_phone: string
  messenger: string
  telegram: string
  viber: string
  whatsapp: string
  show_email: boolean
  show_phone: boolean
  show_secondary_phone: boolean
  show_messenger: boolean
  show_telegram: boolean
  show_viber: boolean
  show_whatsapp: boolean
  show_price: boolean
  show_intro_price: boolean
  show_location: boolean
}

function createProfileFormSnapshot(): ProfileFormSnapshot {
  return {
    public_profile_enabled: profile.public_profile_enabled,
    is_search_visible: profile.is_search_visible,
    public_display_name: profile.public_display_name || '',
    professional_focus: normalizeProfessionalFocus(profile.professional_focus),
    public_profile_summary: profile.public_profile_summary || '',
    setting_text: profile.setting_text || '',
    bio_about: profile.bio_about || '',
    bio_work: profile.bio_work || '',
    bio_approach: profile.bio_approach || '',
    bio_for_whom: profile.bio_for_whom || '',
    request_groups: [...requestGroups.value],
    bio_other: profile.bio_other || '',
    education_summary: profile.education_summary || '',
    education_items_text: educationItemsText.value,
    professional_development_items_text: professionalDevelopmentItemsText.value,
    public_booking_mode: profile.public_booking_mode || 'request_only',
    show_public_availability: profile.show_public_availability ?? false,
    public_booking_slot_policy: profile.public_booking_slot_policy || 'single_hold',
    offers_online: profile.offers_online,
    offers_offline: profile.offers_offline,
    offline_location: profile.offline_location || '',
    experience_years: profile.experience_years,
    specializations: [...specializationList.value],
    languages: [...languageList.value],
    location: profile.location || '',
    price: profile.price === null || profile.price === undefined ? '' : String(profile.price),
    price_currency: profile.price_currency || 'UAH',
    standard_session_duration_minutes: profile.standard_session_duration_minutes,
    intro_duration_minutes: profile.intro_duration_minutes,
    intro_price:
      profile.intro_price === null || profile.intro_price === undefined
        ? ''
        : String(profile.intro_price),
    intro_price_currency: profile.intro_price_currency || 'UAH',
    couple_session_enabled: profile.couple_session_enabled,
    couple_session_price:
      profile.couple_session_price === null || profile.couple_session_price === undefined
        ? ''
        : String(profile.couple_session_price),
    couple_session_price_currency: profile.couple_session_price_currency || 'UAH',
    couple_session_duration_minutes: profile.couple_session_duration_minutes || 50,
    contact_email: profile.contact_email || '',
    contact_phone: profile.contact_phone || '',
    secondary_phone: profile.secondary_phone || '',
    messenger: profile.messenger || '',
    telegram: profile.telegram || '',
    viber: profile.viber || '',
    whatsapp: profile.whatsapp || '',
    show_email: profile.show_email,
    show_phone: profile.show_phone,
    show_secondary_phone: profile.show_secondary_phone ?? false,
    show_messenger: profile.show_messenger,
    show_telegram: profile.show_telegram,
    show_viber: profile.show_viber,
    show_whatsapp: profile.show_whatsapp,
    show_price: profile.show_price,
    show_intro_price: profile.show_intro_price,
    show_location: profile.show_location,
  }
}

const dirtySnapshot = useDirtySnapshot<ProfileFormSnapshot>(createProfileFormSnapshot)

const summaryLength = computed(() => Array.from(profile.public_profile_summary || '').length)
const isUnchangedLegacySummary = computed(() =>
  summaryLength.value > 160 &&
  profile.public_profile_summary === dirtySnapshot.getSavedSnapshot()?.public_profile_summary
)
const summaryError = computed(() =>
  summaryLength.value > 160 && !isUnchangedLegacySummary.value
    ? 'Скоротіть коротке професійне представлення до 160 символів.'
    : ''
)

function applyProfileFormSnapshot(snapshot: ProfileFormSnapshot) {
  const {
    education_items_text,
    professional_development_items_text,
    request_groups,
    ...profileSnapshot
  } = snapshot
  Object.assign(profile, {
    ...profileSnapshot,
    education_items: multilineTextToList(education_items_text),
    professional_development_items: multilineTextToList(professional_development_items_text),
    specializations: [...profileSnapshot.specializations],
    languages: [...profileSnapshot.languages],
  })
  requestGroups.value = [...request_groups]
  educationItemsText.value = education_items_text
  professionalDevelopmentItemsText.value = professional_development_items_text
  specializationList.value = [...profileSnapshot.specializations]
  languageList.value = [...profileSnapshot.languages]
  specializationInput.value = ''
  showOtherSpecialization.value = false
  otherSpecializationInput.value = ''
  languageInput.value = ''
  secondaryPhoneExpanded.value = Boolean(profile.secondary_phone?.trim())
  secondaryPhoneServerError.value = ''
}

const isDirty = computed(() => dirtySnapshot.hasSavedSnapshot.value && dirtySnapshot.isDirty.value)

const stickySaveMessage = computed(() => error.value || 'Є незбережені зміни')

function shouldWarnAboutUnsavedChanges(): boolean {
  return Boolean(isDirty.value)
}

function confirmDiscardUnsavedChanges(): boolean {
  if (!shouldWarnAboutUnsavedChanges()) return true
  return window.confirm(PROFILE_UNSAVED_CHANGES_MESSAGE)
}

function handleBeforeUnload(event: BeforeUnloadEvent) {
  if (!shouldWarnAboutUnsavedChanges()) return
  event.preventDefault()
  event.returnValue = PROFILE_UNSAVED_CHANGES_MESSAGE
  return PROFILE_UNSAVED_CHANGES_MESSAGE
}

onBeforeRouteLeave((_to, _from, next) => {
  if (confirmDiscardUnsavedChanges()) {
    next()
    return
  }
  next(false)
})

function onCancelChanges() {
  if (saving.value) return
  const savedSnapshot = dirtySnapshot.getSavedSnapshot()
  if (!savedSnapshot) return
  applyProfileFormSnapshot(savedSnapshot)
  error.value = ''
  success.value = ''
}

async function loadProfile() {
  loading.value = true
  documentsLoading.value = true
  error.value = ''
  documentsNotice.value = ''
  documentsError.value = ''
  try {
    const profileData = await fetchSpecialistProfile()
    profileLoaded.value = true
    Object.assign(profile, normalizeProfile(profileData))
    requestGroups.value = normalizeRequestGroups(profileData.request_groups)
    secondaryPhoneExpanded.value = Boolean(profile.secondary_phone?.trim())
    secondaryPhoneServerError.value = ''
    languageList.value = sanitizeLanguages(toList(profile.languages))
    specializationList.value = toList(profile.specializations)
    educationItemsText.value = listToMultilineText(profile.education_items)
    professionalDevelopmentItemsText.value = listToMultilineText(
      profile.professional_development_items
    )
    specializationInput.value = ''
    showOtherSpecialization.value = false
    otherSpecializationInput.value = ''
    languageInput.value = ''
    slugDraft.value = resolvedSlug.value
    slugEditOpen.value = false
    slugError.value = ''
    selectedWorkBoundariesSuggestionCategory.value = null
    dirtySnapshot.markSaved()
    syncPersistedVisibilityStateFromSavedSnapshot()
    trackInitialProfileAnalytics()
    setPreviewUrl(photoPreviewUrl, null)
    setPreviewUrl(videoPreviewUrl, null)
    resetDocumentForm()
  } catch (err) {
    profileLoaded.value = false
    error.value = getApiErrorMessage(err, 'Не вдалося завантажити профіль')
  } finally {
    loading.value = false
  }

  if (error.value) {
    documents.value = []
    documentsLoading.value = false
    return
  }

  try {
    const documentData = await fetchProfileDocuments()
    documents.value = sortProfileDocuments(documentData.map(normalizeDocument))
  } catch (err) {
    documents.value = []
    documentsError.value = getApiErrorMessage(err, 'Не вдалося завантажити документи.')
  } finally {
    documentsLoading.value = false
  }
}

async function onSave() {
  if (summaryError.value) {
    error.value = summaryError.value
    success.value = ''
    document.getElementById('publicProfileSummary')?.focus()
    return
  }
  const analyticsPrevious = profileAnalyticsSnapshot()
  const publicationAttempted = isPendingPublication.value
  saving.value = true
  success.value = ''
  error.value = ''
  if (isEmailUnverified.value && (isPendingPublication.value || isPendingSearchEnable.value)) {
    error.value = 'Спочатку підтвердьте email акаунта, щоб опублікувати профіль або показати його в пошуку.'
    saving.value = false
    return
  }
  if (!profile.offers_online && !profile.offers_offline) {
    error.value = 'Оберіть щонайменше один формат консультацій: онлайн або офлайн.'
    saving.value = false
    if (publicationAttempted) {
      productAnalytics.capture('profile_publish_failed', { error_code: 'validation' })
    }
    return
  }
  if (profile.couple_session_enabled && !isPositiveDecimalValue(profile.couple_session_price)) {
    error.value = 'Вкажіть додатну вартість парної консультації.'
    saving.value = false
    if (publicationAttempted) {
      productAnalytics.capture('profile_publish_failed', { error_code: 'validation' })
    }
    return
  }
  if (profile.couple_session_enabled && !profile.couple_session_duration_minutes) {
    error.value = 'Оберіть тривалість парної консультації.'
    saving.value = false
    if (publicationAttempted) {
      productAnalytics.capture('profile_publish_failed', { error_code: 'validation' })
    }
    return
  }
  secondaryPhoneServerError.value = ''
  if (secondaryPhoneClientError.value) {
    error.value = secondaryPhoneClientError.value
    saving.value = false
    if (publicationAttempted) {
      productAnalytics.capture('profile_publish_failed', { error_code: 'validation' })
    }
    return
  }
  try {
    if (showOtherSpecialization.value && otherSpecializationInput.value.trim()) {
      addOtherSpecialization()
    }
    const data = await updateSpecialistProfile(buildProfilePayload())
    Object.assign(profile, normalizeProfile(data))
    requestGroups.value = normalizeRequestGroups(data.request_groups)
    if (requestGroups.value.length > 0) {
      auth.markProductUpdateResolved('specialist_request_groups')
    }
    secondaryPhoneExpanded.value = Boolean(profile.secondary_phone?.trim())
    secondaryPhoneServerError.value = ''
    languageList.value = sanitizeLanguages(toList(profile.languages))
    specializationList.value = toList(profile.specializations)
    educationItemsText.value = listToMultilineText(profile.education_items)
    professionalDevelopmentItemsText.value = listToMultilineText(
      profile.professional_development_items
    )
    specializationInput.value = ''
    showOtherSpecialization.value = false
    otherSpecializationInput.value = ''
    languageInput.value = ''
    slugDraft.value = resolvedSlug.value
    dirtySnapshot.markSaved()
    syncPersistedVisibilityStateFromSavedSnapshot()
    trackProfileSaveTransitions(analyticsPrevious)
    success.value = data.profile_notice?.detail || PROFILE_SAVE_SUCCESS_MESSAGE
  } catch (err) {
    if (publicationAttempted) {
      productAnalytics.capture('profile_publish_failed', {
        error_code: profilePublicationErrorCode(err),
      })
    }
    const payload = (err as { response?: { data?: any } })?.response?.data
    if (payload?.code === 'PROFILE_NOT_READY') {
      if (payload.readiness) {
        profile.public_profile_readiness = payload.readiness
      }
      profile.public_profile_enabled = false
      profile.is_search_visible = false
      error.value = buildProfileNotReadyMessage(readinessLabelsForKeys(payload.missing_items))
    } else {
      secondaryPhoneServerError.value = fieldErrorMessage(payload, 'secondary_phone')
      error.value = emailVerificationRequiredMessage(
        err,
        getApiErrorMessage(err, PROFILE_SAVE_ERROR_MESSAGE)
      )
    }
  } finally {
    saving.value = false
  }
}

function startSlugEdit() {
  slugDraft.value = resolvedSlug.value
  slugEditOpen.value = true
  slugError.value = ''
}

function cancelSlugEdit() {
  slugEditOpen.value = false
  slugDraft.value = resolvedSlug.value
  slugError.value = ''
}

function mapSlugUpdateError(err: unknown): string {
  const payload = (err as { response?: { data?: any } })?.response?.data
  const code =
    String(payload?.code || '').trim() ||
    String(payload?.slug?.[0]?.code || '').trim() ||
    String(payload?.slug?.[0] || '').trim()
  if (code === 'SLUG_INVALID') {
    return 'Некоректний формат адреси. Використайте латинські літери, цифри або дефіс.'
  }
  if (code === 'SLUG_RESERVED') {
    return 'Ця адреса недоступна. Спробуйте інший варіант.'
  }
  if (code === 'SLUG_TAKEN') {
    return 'Ця адреса вже зайнята. Спробуйте іншу.'
  }
  return ''
}

async function saveSlug() {
  const nextSlug = slugDraft.value.trim()
  if (!nextSlug) {
    slugError.value = 'Некоректний формат адреси. Використайте латинські літери, цифри або дефіс.'
    return
  }
  slugSaving.value = true
  slugError.value = ''
  error.value = ''
  success.value = ''
  copyStatus.value = ''
  try {
    const data = await updateSpecialistProfile({ slug: nextSlug })
    Object.assign(profile, normalizeProfile(data))
    slugDraft.value = resolvedSlug.value
    slugEditOpen.value = false
    success.value = 'Адресу профілю оновлено.'
  } catch (err) {
    slugError.value = mapSlugUpdateError(err) || getApiErrorMessage(err, 'Не вдалося оновити адресу')
  } finally {
    slugSaving.value = false
  }
}

async function onCopyLink() {
  copyStatus.value = ''
  if (!isPublicProfilePublished.value) {
    copyStatus.value = 'Посилання стане доступним клієнтам після публікації сторінки.'
    return
  }
  if (!publicCopyUrl.value) {
    copyStatus.value = 'Публічного посилання ще немає.'
    return
  }
  try {
    await navigator.clipboard.writeText(publicCopyUrl.value)
    copyStatus.value = 'Посилання скопійовано'
  } catch {
    copyStatus.value = 'Не вдалося скопіювати.'
  }
}

async function onPhotoSelected(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  error.value = ''
  photoMediaError.value = ''
  if (!isAllowedFileType(file, ALLOWED_PHOTO_MIME, ALLOWED_PHOTO_EXT)) {
    photoMediaError.value = 'Підтримуються формати JPG, PNG, WEBP.'
    input.value = ''
    return
  }
  if (file.size > MAX_PHOTO_BYTES) {
    photoMediaError.value = 'Фото перевищує допустимий розмір 5 МБ.'
    input.value = ''
    return
  }
  openCropper(file)
  input.value = ''
}

async function onVideoSelected(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  videoMediaError.value = ''
  if (!isAllowedFileType(file, ALLOWED_VIDEO_MIME, ALLOWED_VIDEO_EXT)) {
    videoMediaError.value = 'Підтримуються формати MP4, MOV, WEBM.'
    input.value = ''
    return
  }
  if (file.size > MAX_VIDEO_BYTES) {
    videoMediaError.value = 'Відео перевищує допустимий розмір 100 МБ.'
    input.value = ''
    return
  }
  setPreviewUrl(videoPreviewUrl, file)
  videoUploading.value = true
  error.value = ''
  try {
    const data = await uploadProfileVideo(file)
    Object.assign(profile, normalizeProfile(data))
    setPreviewUrl(videoPreviewUrl, null)
    success.value = 'Відео завантажено.'
  } catch (err) {
    error.value = getApiErrorMessage(err, 'Не вдалося завантажити відео')
  } finally {
    videoUploading.value = false
    input.value = ''
  }
}

async function onDeletePhoto() {
  if (photoDeleting.value || photoUploading.value) return
  error.value = ''
  photoMediaError.value = ''
  success.value = ''
  photoDeleting.value = true
  try {
    const data = await updateSpecialistProfile({ photo_url: '' })
    Object.assign(profile, normalizeProfile(data))
    setPreviewUrl(photoPreviewUrl, null)
    photoDeleteHoverVisible.value = false
    success.value = 'Фото видалено.'
  } catch (err) {
    error.value = getApiErrorMessage(err, 'Не вдалося видалити фото')
  } finally {
    photoDeleting.value = false
  }
}

async function onDeleteVideo() {
  if (videoDeleting.value || videoUploading.value) return
  error.value = ''
  videoMediaError.value = ''
  success.value = ''
  videoDeleting.value = true
  try {
    const data = await updateSpecialistProfile({ video_url: '' })
    Object.assign(profile, normalizeProfile(data))
    setPreviewUrl(videoPreviewUrl, null)
    videoDeleteHoverVisible.value = false
    success.value = 'Відео видалено.'
  } catch (err) {
    error.value = getApiErrorMessage(err, 'Не вдалося видалити відео')
  } finally {
    videoDeleting.value = false
  }
}

function normalizeProfile(data: SpecialistProfile): SpecialistProfile {
  const canonicalSlug = String(data.slug || '').trim()
  const canonicalPath =
    normalizePublicProfilePath(data.public_profile_path) ||
    (canonicalSlug ? `/s/${canonicalSlug}` : '')
  const canonicalUrl =
    normalizePublicProfileUrl(data.public_profile_url) ||
    (canonicalPath ? `${window.location.origin}${canonicalPath}` : '')

  return {
    ...data,
    slug: canonicalSlug,
    public_slug: String(data.public_slug || canonicalSlug).trim(),
    public_profile_path: canonicalPath,
    public_profile_url: canonicalUrl,
    public_profile_readiness: data.public_profile_readiness || null,
    profile_notice: data.profile_notice || null,
    public_booking_mode: data.public_booking_mode || 'request_only',
    show_public_availability: data.show_public_availability ?? false,
    public_booking_slot_policy: data.public_booking_slot_policy || 'single_hold',
    offers_online: typeof data.offers_online === 'boolean' ? data.offers_online : true,
    offers_offline: typeof data.offers_offline === 'boolean' ? data.offers_offline : false,
    offline_location: data.offline_location || '',
    professional_focus: normalizeProfessionalFocus(data.professional_focus),
    display_name: data.display_name || data.public_display_name || '',
    public_display_name: data.public_display_name ?? data.display_name ?? '',
    public_profile_summary: data.public_profile_summary || '',
    setting_text: data.setting_text || '',
    bio_about: data.bio_about || '',
    bio_work: data.bio_work || '',
    bio_approach: data.bio_approach || '',
    bio_for_whom: data.bio_for_whom || '',
    bio_other: data.bio_other || '',
    education_summary: data.education_summary || '',
    education_items: toStringList(data.education_items),
    professional_development_items: toStringList(data.professional_development_items),
    show_bio_about: data.show_bio_about ?? true,
    show_bio_work: data.show_bio_work ?? true,
    show_bio_approach: data.show_bio_approach ?? true,
    show_bio_for_whom: data.show_bio_for_whom ?? true,
    show_bio_other: data.show_bio_other ?? true,
    specializations: toStringValue(data.specializations),
    languages: toStringValue(data.languages),
    location: data.location || '',
    experience_years: typeof data.experience_years === 'number' ? data.experience_years : 0,
    price: data.price === null || data.price === undefined ? '' : String(data.price),
    price_currency: data.price_currency || 'UAH',
    standard_session_duration_minutes:
      typeof data.standard_session_duration_minutes === 'number'
        ? data.standard_session_duration_minutes
        : 50,
    intro_duration_minutes: typeof data.intro_duration_minutes === 'number' ? data.intro_duration_minutes : 30,
    intro_price:
      data.intro_price === null || data.intro_price === undefined
        ? ''
        : String(data.intro_price),
    intro_price_currency: data.intro_price_currency || 'UAH',
    couple_session_enabled: data.couple_session_enabled ?? false,
    couple_session_price:
      data.couple_session_price === null || data.couple_session_price === undefined
        ? ''
        : String(data.couple_session_price),
    couple_session_price_currency: data.couple_session_price_currency || 'UAH',
    couple_session_duration_minutes:
      typeof data.couple_session_duration_minutes === 'number'
        ? data.couple_session_duration_minutes
        : 50,
    contact_email: data.contact_email || '',
    contact_phone: data.contact_phone || '',
    secondary_phone: data.secondary_phone || '',
    messenger: data.messenger || '',
    telegram: data.telegram || '',
    viber: data.viber || '',
    whatsapp: data.whatsapp || '',
    photo_url: data.photo_url || '',
    video_url: data.video_url || '',
    show_telegram: data.show_telegram ?? false,
    show_secondary_phone: data.show_secondary_phone ?? false,
    show_viber: data.show_viber ?? false,
    show_whatsapp: data.show_whatsapp ?? false,
    show_intro_price: data.show_intro_price ?? false,
  }
}

function addLanguage() {
  const raw = languageInput.value.trim()
  if (!raw) return
  const cleaned = raw.replace(/,+$/, '').trim()
  if (!cleaned) {
    languageInput.value = ''
    return
  }
  const existing = new Set(languageList.value.map((item) => item.toLowerCase()))
  if (disallowedLanguages.has(cleaned.toLowerCase())) {
    languageInput.value = ''
    return
  }
  if (!existing.has(cleaned.toLowerCase())) {
    languageList.value = [...languageList.value, cleaned]
  }
  languageInput.value = ''
}

function removeLanguage(language: string, index: number) {
  if (index >= 0 && index < languageList.value.length && languageList.value[index] === language) {
    languageList.value.splice(index, 1)
    return
  }
  const fallbackIndex = languageList.value.findIndex((item) => item === language)
  if (fallbackIndex >= 0) {
    languageList.value.splice(fallbackIndex, 1)
  }
}

function onLanguageKeydown(event: KeyboardEvent) {
  if (event.key === ',') {
    event.preventDefault()
    addLanguage()
  }
}

function onLanguageInput() {
  const value = languageInput.value.trim()
  if (!value) return
  if (languageOptions.includes(value)) {
    addLanguage()
  }
}

function getFileExtension(fileName: string) {
  const normalized = fileName.trim().toLowerCase()
  const idx = normalized.lastIndexOf('.')
  if (idx === -1 || idx === normalized.length - 1) return ''
  return normalized.slice(idx + 1)
}

function isAllowedFileType(file: File, allowedMime: Set<string>, allowedExt: Set<string>) {
  const mime = (file.type || '').toLowerCase()
  if (mime && allowedMime.has(mime)) return true
  const extension = getFileExtension(file.name)
  return Boolean(extension && allowedExt.has(extension))
}

function addSpecialization() {
  const value = specializationInput.value.trim()
  appendSpecializationValue(value)
  specializationInput.value = ''
}

function appendSpecializationValue(value: string) {
  if (!value) return
  if (value.toLowerCase() === 'інше') {
    showOtherSpecialization.value = true
    otherSpecializationInput.value = ''
    return
  }
  if (!specializationList.value.includes(value)) {
    specializationList.value.push(value)
  }
}

function addOtherSpecialization() {
  const value = otherSpecializationInput.value.trim()
  if (!value) return
  if (!specializationList.value.includes(value)) {
    specializationList.value.push(value)
  }
  otherSpecializationInput.value = ''
  showOtherSpecialization.value = false
}

function removeSpecialization(index: number) {
  if (index < 0 || index >= specializationList.value.length) return
  specializationList.value.splice(index, 1)
}

function onSpecializationKeydown(event: KeyboardEvent) {
  if (event.key === ',') {
    event.preventDefault()
    addSpecialization()
  }
}

function onSpecializationInput() {
  const value = specializationInput.value.trim()
  if (!value) return
  if (value.toLowerCase() === 'інше') {
    addSpecialization()
    return
  }
  if (specializationPresetOptions.value.includes(value)) {
    addSpecialization()
  }
}

function isSpecializationSelected(value: string): boolean {
  return specializationList.value.includes(value)
}

function appendSpecializationSuggestion(value: string) {
  appendSpecializationValue(value)
}

function toStringValue(value: string | string[] | null | undefined): string {
  if (!value) return ''
  if (Array.isArray(value)) return value.join(', ')
  if (value === '[]') return ''
  return String(value)
}

function toList(value: string | string[] | null | undefined): string[] {
  if (!value) return []
  if (Array.isArray(value)) return value.map((item) => item.trim()).filter(Boolean)
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

function sanitizeLanguages(list: string[]): string[] {
  return list.filter((item) => !disallowedLanguages.has(item.trim().toLowerCase()))
}

onMounted(() => {
  window.addEventListener('beforeunload', handleBeforeUnload)
  loadProfile()
})

watch(
  () => [profileLoaded.value, route.query.focus],
  async ([loaded, focus]) => {
    if (!loaded || typeof focus !== 'string' || !focus.trim()) return
    await nextTick()
    focusProfileReadinessTarget(focus, true)
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', handleBeforeUnload)
  clearProfileFocusAttentionTimer()
  if (pendingDocumentPreviewUrl.value) {
    URL.revokeObjectURL(pendingDocumentPreviewUrl.value)
  }
})
</script>

<style scoped>
.profile {
  display: grid;
  gap: 18px;
  min-width: 0;
}

.profile-notice {
  display: grid;
  gap: 10px;
  padding: 12px;
  border: 1px solid color-mix(in srgb, var(--primary) 20%, var(--border));
  border-radius: var(--radius-sm);
  background: color-mix(in srgb, var(--primary) 6%, #ffffff);
}

.profile-notice__text {
  margin: 0;
  color: var(--text);
}

.profile__hero {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 22px;
  min-width: 0;
  background: #fff;
  border: 1px solid var(--pc-border);
  border-radius: var(--radius-md);
  padding: 18px 20px;
}

.profile__hero-main {
  display: grid;
  gap: 8px;
  min-width: 0;
  max-width: 760px;
}

.profile__title {
  margin: 0;
  color: var(--pc-navy-950);
  font-size: 28px;
  line-height: 1.2;
}

.profile__subtitle {
  margin: 0;
  max-width: 680px;
  color: var(--pc-text-muted);
  line-height: 1.45;
  white-space: normal;
  overflow-wrap: break-word;
}

.profile-grid {
  display: grid;
  gap: 16px;
  min-width: 0;
}

.profile-grid > * {
  min-width: 0;
}

.profile-summary-card {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1.2fr) auto;
  align-items: stretch;
  gap: 12px;
  padding: 14px;
  border: 1px solid color-mix(in srgb, var(--pc-navy-900) 14%, var(--pc-border));
  border-radius: var(--pc-radius-card);
  background: #ffffff;
  box-shadow: 0 12px 26px rgba(18, 52, 90, 0.06);
}

.profile-summary-card__group {
  min-width: 0;
  display: grid;
  align-content: start;
  gap: 6px;
}

.profile-summary-card__eyebrow {
  color: var(--pc-text-muted);
  font-size: 12px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.02em;
}

.profile-summary-card__status {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  color: var(--pc-navy-950);
  font-weight: 800;
  line-height: 1.25;
}

.profile-summary-card__dot {
  flex: 0 0 auto;
  width: 10px;
  height: 10px;
  border-radius: 999px;
  background: #c56b5d;
  box-shadow: 0 0 0 4px color-mix(in srgb, #c56b5d 14%, transparent);
}

.profile-summary-card__dot--on {
  background: #2f8f63;
  box-shadow: 0 0 0 4px color-mix(in srgb, #2f8f63 14%, transparent);
}

.profile-summary-card__dot--off {
  background: #c56b5d;
  box-shadow: 0 0 0 4px color-mix(in srgb, #c56b5d 14%, transparent);
}

.profile-summary-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-width: 0;
}

.profile-summary-card__title {
  margin: 0;
  color: var(--pc-navy-950);
  font-size: 15px;
  font-weight: 800;
}

.profile-summary-card__count {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  min-height: 26px;
  padding: 3px 9px;
  border-radius: var(--radius-sm);
  background: color-mix(in srgb, var(--pc-primary-soft) 70%, #ffffff);
  color: var(--pc-navy-900);
  font-size: 13px;
  font-weight: 800;
  white-space: nowrap;
}

.profile-summary-card__text {
  margin: 0;
  color: var(--pc-text-muted);
  font-size: 13px;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.profile-summary-card__missing {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
}

.profile-summary-card__hidden-data {
  display: grid;
  gap: 6px;
  margin-top: 8px;
  padding: 10px;
  border: 1px solid color-mix(in srgb, #b76a00 35%, var(--pc-border));
  border-radius: var(--pc-radius-control);
  background: color-mix(in srgb, #fff4df 72%, #ffffff);
}

.profile-summary-card__hidden-data ul {
  margin: 0;
  padding-left: 18px;
  color: var(--pc-navy-900);
  font-size: 12px;
  line-height: 1.5;
}

.profile-summary-card__missing-label {
  color: var(--pc-text-muted);
  font-size: 13px;
  font-weight: 700;
}

.profile-summary-card__chip {
  display: inline-flex;
  align-items: center;
  min-height: 26px;
  padding: 3px 9px;
  border: 1px solid color-mix(in srgb, #c56b5d 24%, var(--pc-border));
  border-radius: 999px;
  background: color-mix(in srgb, #c56b5d 8%, #ffffff);
  color: #91463d;
  font-size: 12px;
  font-weight: 700;
}

.profile-summary-card__chip--action {
  cursor: pointer;
  font: inherit;
}

.profile-summary-card__chip--action:hover {
  border-color: color-mix(in srgb, #91463d 50%, var(--pc-border));
  background: color-mix(in srgb, #c56b5d 14%, #ffffff);
}

.profile-summary-card__chip--action:focus-visible {
  outline: 2px solid var(--pc-navy-700);
  outline-offset: 2px;
}

.profile-summary-card__chip--action:active {
  transform: translateY(1px);
}

.profile-summary-card__actions {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  justify-self: end;
  gap: 8px;
  min-width: 0;
}

.profile-summary-card__public-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  max-width: 100%;
}

.profile-summary-card__share-action {
  min-width: 180px;
  gap: 8px;
  white-space: normal;
  text-align: center;
}

.profile-summary-card__share-action svg {
  flex: 0 0 auto;
}

.profile-summary-card__primary-action {
  min-width: 180px;
  white-space: normal;
  text-align: center;
}

.profile-summary-card__secondary-action {
  min-width: 180px;
  white-space: normal;
  text-align: center;
}

.profile-summary-card__action-helper {
  max-width: 220px;
  margin: 0;
  color: var(--pc-text-muted);
  font-size: 12px;
  line-height: 1.35;
  text-align: center;
}

.panel {
  border: 1px solid var(--pc-border);
  border-radius: var(--pc-radius-panel);
  padding: 18px;
  background: #fff;
  box-shadow: var(--pc-shadow-soft);
  display: grid;
  gap: 14px;
}

.panel > * {
  min-width: 0;
}

.panel__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.panel__header > * {
  min-width: 0;
}

.panel__title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 500;
  color: color-mix(in srgb, var(--text-2) 92%, #ffffff);
}

.panel__hint {
  margin: 6px 0 0;
  font-size: 13px;
  line-height: 1.45;
  color: color-mix(in srgb, var(--muted) 88%, #5e6b74);
  max-width: 640px;
}

.panel__meta {
  font-size: 12px;
  color: var(--muted);
}

.badge--soft {
  border: 1px solid color-mix(in srgb, var(--pc-navy-900) 28%, var(--pc-border));
  border-radius: var(--pc-radius-control);
  background: color-mix(in srgb, var(--pc-primary-soft) 82%, #ffffff);
  color: var(--pc-navy-900);
}

.panel--highlight {
  background: color-mix(in srgb, var(--pc-primary-soft) 28%, #ffffff);
}

.details-stack {
  display: grid;
  gap: 10px;
}

.details {
  border: 1px solid var(--pc-border);
  border-radius: var(--pc-radius-card);
  padding: 10px 12px;
  background: #ffffff;
}

.details summary {
  cursor: pointer;
  font-weight: 600;
}

.details[open] summary {
  margin-bottom: 10px;
}

.details[open] {
  border-color: color-mix(in srgb, var(--pc-navy-900) 24%, var(--pc-border));
  background: color-mix(in srgb, var(--pc-primary-soft) 42%, #ffffff);
}

.field-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.secondary-phone-add {
  justify-self: flex-start;
}

.secondary-phone-block {
  display: grid;
  gap: 6px;
}

.secondary-phone-remove {
  justify-self: flex-start;
}

.field-error {
  margin: 0;
  color: #b42318;
  font-size: 12px;
  line-height: 1.4;
}

.meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 13px;
  color: var(--muted);
}

.contact {
  display: grid;
  gap: 6px;
  font-size: 13px;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.panel--final-check {
  background: color-mix(in srgb, var(--pc-primary-soft) 24%, #ffffff);
  border-style: dashed;
}

.final-check-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.final-check-note {
  margin-top: -4px;
  font-size: 13px;
}

.profile-footer {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 8px;
}

.contacts-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 520px);
  gap: 16px;
  align-items: start;
}

.media-preview {
  display: grid;
  gap: 16px;
  width: 100%;
}

.media-preview--side {
  grid-template-columns: repeat(2, minmax(0, 240px));
  align-items: stretch;
  justify-content: start;
}

.media-preview--side .media-card {
  width: 100%;
}

.media-card {
  border: 1px dashed var(--pc-border);
  border-radius: var(--pc-radius-card);
  padding: 10px;
  background: #ffffff;
  display: grid;
  gap: 10px;
  grid-template-rows: auto 1fr auto;
  min-height: 200px;
}

.media-title {
  font-size: 13px;
  color: var(--muted);
}

.media-hint {
  font-size: 12px;
  color: var(--muted);
}

.media-hint--note {
  margin-top: -6px;
}

.media-frame {
  position: relative;
  width: 100%;
  aspect-ratio: 1 / 1;
  border-radius: var(--pc-radius-card);
  border: 1px solid var(--pc-border);
  background: #fff;
  display: grid;
  place-items: center;
  overflow: hidden;
}

.media-frame img,
.media-frame video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  border-radius: 12px;
}

.media-remove-btn {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.85);
  background: rgba(15, 43, 58, 0.8);
  color: #fff;
  font-size: 18px;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.15s ease;
  z-index: 3;
}

.media-remove-btn:hover {
  background: rgba(15, 43, 58, 0.95);
}

.media-remove-btn:focus-visible {
  opacity: 1;
  pointer-events: auto;
  outline: 2px solid #fff;
  outline-offset: 1px;
}

.media-card:hover .media-remove-btn,
.media-card:focus-within .media-remove-btn,
.media-remove-btn.is-visible {
  opacity: 1;
  pointer-events: auto;
}

@media (hover: none) {
  .media-remove-btn {
    opacity: 1;
    pointer-events: auto;
  }
}

.cropper-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 27, 43, 0.55);
  display: grid;
  place-items: center;
  padding: 24px;
  z-index: 80;
}

.cropper-modal {
  width: min(720px, 92vw);
  background: #fff;
  border-radius: var(--pc-radius-panel);
  box-shadow: var(--pc-shadow-soft);
  display: grid;
  gap: 12px;
  padding: 16px;
  max-height: min(90vh, 820px);
}

.cropper-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.cropper-title {
  font-weight: 600;
}

.cropper-body {
  width: 100%;
  aspect-ratio: 1 / 1;
  border-radius: var(--pc-radius-card);
  overflow: hidden;
  background: #f3f6f7;
  max-height: 60vh;
}

.cropper {
  width: 100%;
  height: 100%;
}

.cropper-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.media-empty {
  font-size: 12px;
  color: var(--muted);
  text-align: center;
  padding: 12px;
}

.media-status {
  font-size: 12px;
  color: var(--muted);
}

.media-status--error {
  color: #a63535;
}

.form--profile-basics {
  gap: 14px;
}

.form-group {
  display: grid;
  gap: 12px;
}

.form-group + .form-group {
  margin-top: 2px;
  padding-top: 14px;
  border-top: 1px solid color-mix(in srgb, var(--line) 72%, #ffffff);
}

.field-label {
  display: inline-block;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.35;
  color: color-mix(in srgb, var(--text-2) 90%, #ffffff);
}

.field-label--section {
  margin-bottom: 1px;
}

.field-help {
  font-size: 12px;
  line-height: 1.5;
  color: color-mix(in srgb, var(--muted) 85%, #667580);
}

.quick-suggestions {
  margin-top: 10px;
  border: 1px dashed var(--pc-border);
  border-radius: var(--pc-radius-card);
  padding: 10px;
  background: color-mix(in srgb, var(--pc-primary-soft) 38%, #ffffff);
  display: grid;
  gap: 8px;
}

.quick-suggestions__title {
  font-size: 12px;
  font-weight: 600;
  color: color-mix(in srgb, var(--text-2) 84%, #ffffff);
}

.quick-suggestions__tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.quick-suggestions__tab {
  border: 1px solid var(--pc-border);
  background: #fff;
  color: color-mix(in srgb, var(--text-2) 84%, #ffffff);
  border-radius: var(--pc-radius-control);
  padding: 5px 9px;
  font-size: 12px;
  line-height: 1.25;
  cursor: pointer;
}

.quick-suggestions__tab.is-active {
  border-color: color-mix(in srgb, var(--pc-navy-900) 36%, var(--pc-border));
  background: color-mix(in srgb, var(--pc-primary-soft) 80%, #ffffff);
  color: var(--pc-navy-900);
}

.quick-suggestions__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.quick-suggestion-chip {
  border: 1px solid var(--pc-border);
  background: #fff;
  color: color-mix(in srgb, var(--text-2) 84%, #ffffff);
  border-radius: var(--pc-radius-control);
  padding: 5px 9px;
  font-size: 12px;
  line-height: 1.25;
  cursor: pointer;
}

.quick-suggestion-chip.is-selected,
.quick-suggestion-chip:disabled {
  border-color: color-mix(in srgb, var(--pc-navy-900) 32%, var(--pc-border));
  background: color-mix(in srgb, var(--pc-primary-soft) 76%, #ffffff);
  color: var(--pc-navy-900);
}

.quick-suggestion-chip.is-selected {
  cursor: pointer;
}

.quick-suggestion-chip:disabled {
  cursor: default;
}

.check {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 13px;
  line-height: 1.35;
  color: color-mix(in srgb, var(--text-2) 82%, #ffffff);
}

.check__hint {
  flex-basis: 100%;
  padding-left: 22px;
  color: var(--muted);
  font-size: 12px;
}

.check input[type="checkbox"],
.check input[type="radio"] {
  margin: 0;
  accent-color: var(--pc-navy-900);
}

.slot-policy-block {
  display: grid;
  gap: 8px;
}

.slot-policy-heading {
  font-size: 12px;
  font-weight: 700;
  line-height: 1.3;
  color: var(--pc-navy-900);
}

.slot-policy-options {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 8px;
}

.slot-policy-option {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  border: 1px solid var(--pc-border);
  border-radius: var(--pc-radius-control);
  background: #ffffff;
  padding: 10px;
  color: color-mix(in srgb, var(--text-2) 88%, #ffffff);
}

.slot-policy-option input {
  margin-top: 2px;
  accent-color: var(--pc-navy-900);
}

.slot-policy-option strong,
.slot-policy-option small {
  display: block;
}

.slot-policy-option strong {
  font-size: 13px;
  line-height: 1.25;
  color: var(--pc-navy-900);
}

.slot-policy-option small {
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.4;
  color: color-mix(in srgb, var(--muted) 88%, #667580);
}

.profile-grid .input,
.profile-grid select,
.profile-grid textarea {
  width: 100%;
  min-width: 0;
  max-width: 100%;
  border: 1px solid var(--pc-border);
  border-radius: var(--pc-radius-control);
  background: #ffffff;
}

.profile-grid .input:focus,
.profile-grid select:focus,
.profile-grid textarea:focus {
  border-color: color-mix(in srgb, var(--pc-navy-900) 42%, var(--pc-border));
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--pc-primary-soft) 58%, transparent);
  outline: none;
}

.field--attention {
  outline: 3px solid color-mix(in srgb, var(--pc-warning) 24%, transparent);
  outline-offset: 4px;
  border-radius: var(--pc-radius-card);
}

.profile-grid .btn {
  border-radius: var(--pc-radius-control);
}

.profile-grid .btn:not(.btn--ghost):not(.btn--danger) {
  border-color: var(--pc-navy-900);
  background: linear-gradient(180deg, var(--pc-navy-900), var(--pc-navy-950));
  color: #ffffff;
}

.profile-grid .btn--ghost {
  border-color: var(--pc-border);
  background: #ffffff;
  color: var(--pc-navy-900);
}

.profile-grid .btn--ghost:hover,
.profile-grid .btn--ghost:focus-visible {
  border-color: color-mix(in srgb, var(--pc-navy-900) 26%, var(--pc-border));
  background: color-mix(in srgb, var(--pc-primary-soft) 58%, #ffffff);
  color: var(--pc-navy-900);
}

.form--profile-basics .input::placeholder {
  color: color-mix(in srgb, var(--muted) 62%, #ffffff);
}

.field-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.offer-settings .field-row {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.field--compact {
  min-width: 0;
  margin: 0;
}

.field--format {
  gap: 7px;
}

.meeting-format-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin: 4px 0 2px;
}

.field--half {
  margin: 0;
}

.input--file {
  padding: 10px 12px;
}

.input--select {
  min-width: 120px;
}

.documents-uploader {
  display: grid;
  gap: 10px;
  min-width: 0;
  border: 1px dashed var(--pc-border);
  border-radius: var(--pc-radius-card);
  padding: 12px;
  background: #ffffff;
}

.documents-uploader__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.documents-uploader__grid > * {
  min-width: 0;
}

.documents-upload-area {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  padding: 12px;
  border: 1px dashed var(--pc-border);
  border-radius: var(--pc-radius-card);
  background: color-mix(in srgb, var(--pc-primary-soft) 30%, #ffffff);
  transition: border-color 160ms ease, background-color 160ms ease;
}

.documents-upload-area--active {
  border-color: var(--pc-navy-900);
  background: color-mix(in srgb, var(--pc-primary-soft) 56%, #ffffff);
}

.documents-upload-area--disabled {
  opacity: 0.68;
}

.documents-file-input {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.documents-file-input:focus-visible + .btn {
  outline: 2px solid var(--pc-navy-900);
  outline-offset: 2px;
}

.documents-upload-area__copy,
.documents-pending-card__content,
.documents-item__details {
  display: grid;
  gap: 4px;
  min-width: 0;
}

.documents-pending-card,
.documents-item__body {
  display: grid;
  grid-template-columns: 112px minmax(0, 1fr);
  gap: 12px;
  align-items: start;
  min-width: 0;
}

.documents-pending-card {
  padding: 12px;
  border: 1px solid var(--pc-border);
  border-radius: var(--pc-radius-card);
  background: #ffffff;
}

.documents-preview {
  width: 112px;
  min-height: 88px;
  border: 1px solid var(--pc-border);
  border-radius: var(--pc-radius-control);
  background: color-mix(in srgb, var(--pc-primary-soft) 24%, #ffffff);
  display: grid;
  place-items: center;
  overflow: hidden;
  color: var(--pc-text-muted);
  font-size: 13px;
  text-align: center;
}

.documents-preview img {
  width: 100%;
  height: 100%;
  min-height: 88px;
  object-fit: cover;
}

.documents-preview__pdf,
.documents-preview__file,
.documents-preview__missing {
  padding: 10px;
}

.documents-preview__missing {
  font-size: 12px;
  line-height: 1.3;
}

.documents-meta-line {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 10px;
  min-width: 0;
  color: var(--pc-text-muted);
  font-size: 13px;
}

.documents-visibility-control {
  align-items: flex-start;
}

.documents-visibility-control small {
  display: block;
  margin-top: 2px;
  color: var(--pc-text-muted);
  font-size: 12px;
  line-height: 1.35;
}

.final-check-note--warning {
  color: #9a4c00;
  font-weight: 700;
}

.documents-uploader__actions {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.documents-empty {
  min-width: 0;
  border: 1px dashed var(--pc-border);
  border-radius: var(--pc-radius-card);
  padding: 12px;
  color: var(--muted);
  background: #fff;
}

.documents-list {
  display: grid;
  gap: 12px;
}

.documents-item {
  border: 1px solid var(--pc-border);
  border-radius: var(--pc-radius-card);
  padding: 12px;
  background: #fff;
  box-shadow: var(--pc-shadow-soft);
  display: grid;
  gap: 10px;
}

.documents-item__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.documents-item__meta {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}

.documents-kind {
  display: inline-flex;
  align-items: center;
  padding: 4px 8px;
  border-radius: var(--pc-radius-control);
  background: color-mix(in srgb, var(--pc-primary-soft) 76%, #ffffff);
  border: 1px solid color-mix(in srgb, var(--pc-navy-900) 22%, var(--pc-border));
  font-size: 12px;
  color: var(--pc-navy-900);
}

.documents-visibility {
  display: inline-flex;
  align-items: center;
  padding: 4px 8px;
  border-radius: var(--pc-radius-control);
  font-size: 12px;
  border: 1px solid var(--pc-border);
}

.documents-visibility--public {
  background: color-mix(in srgb, var(--pc-primary-soft) 76%, #ffffff);
  border-color: color-mix(in srgb, var(--pc-navy-900) 24%, var(--pc-border));
  color: var(--pc-navy-900);
}

.documents-visibility--private {
  background: #ffffff;
  border-color: var(--pc-border);
  color: var(--pc-text-muted);
}

.documents-item__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.documents-item__actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.is-hidden {
  display: none;
}

.chip-field {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: var(--pc-radius-control);
  background: color-mix(in srgb, var(--pc-primary-soft) 48%, #ffffff);
  border: 1px solid var(--pc-border);
  font-size: 12px;
}

.chip-remove {
  background: transparent;
  border: none;
  padding: 0;
  cursor: pointer;
  font-size: 14px;
  line-height: 1;
  color: var(--muted);
}

.chip-input {
  min-width: 220px;
  flex: 1;
}

.profile-search-visibility {
  display: grid;
  gap: 10px;
  border: 2px solid color-mix(in srgb, var(--pc-teal-500) 44%, var(--pc-border));
  border-radius: var(--radius-md);
  padding: 16px;
  background: color-mix(in srgb, var(--pc-teal-500) 12%, #fff);
}

.profile-search-visibility h3 {
  margin: 0;
  color: var(--pc-navy-950);
  font-size: 15px;
  line-height: 1.25;
}

.profile-search-visibility p {
  margin: 0;
  color: var(--muted);
  font-size: 14px;
  line-height: 1.45;
}

.profile-search-visibility__eyebrow {
  color: color-mix(in srgb, var(--pc-teal-500) 48%, var(--pc-navy-950));
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.profile-link-callout {
  display: grid;
  gap: 12px;
  border: 1px solid color-mix(in srgb, var(--pc-navy-900) 18%, var(--pc-border));
  border-radius: var(--radius-md);
  padding: 14px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(247, 250, 250, 0.94)),
    #fff;
}

.profile-link-callout__label {
  color: var(--pc-navy-950);
  font-size: 14px;
  font-weight: 700;
}

.profile-link-callout__url {
  width: 100%;
}

.profile-link-callout__status {
  display: inline-flex;
  justify-self: start;
  padding: 6px 10px;
  border-radius: var(--radius-xs);
  color: var(--pc-text-muted);
  background: color-mix(in srgb, var(--pc-surface) 92%, #ffffff);
  font-size: 13px;
  font-weight: 600;
}

.profile-link-callout__status--success {
  color: #226a4a;
  background: color-mix(in srgb, #2f8f63 10%, #ffffff);
}

.slug-row {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.slug {
  display: inline-flex;
  padding: 8px 12px;
  border-radius: var(--pc-radius-control);
  background: color-mix(in srgb, var(--pc-surface) 94%, #ffffff);
  border: 1px dashed var(--pc-border);
  font-size: 13px;
  overflow-wrap: anywhere;
}

.slug-edit {
  margin-top: 10px;
  display: grid;
  gap: 10px;
  border: 1px solid var(--pc-border);
  border-radius: var(--pc-radius-card);
  padding: 10px 12px;
  background: #fff;
}

.slug-edit__preview {
  font-size: 12px;
  color: var(--muted);
}

.slug-edit__actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.slug-input {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  border: 1px solid var(--pc-border);
  border-radius: var(--pc-radius-control);
  overflow: hidden;
  background: #fff;
}

.slug-input__prefix {
  padding: 0 10px;
  font-size: 13px;
  color: var(--muted);
  border-right: 1px solid var(--pc-border);
  background: color-mix(in srgb, var(--pc-primary-soft) 48%, #ffffff);
  min-height: 38px;
  display: inline-flex;
  align-items: center;
}

.slug-input .input {
  border: 0;
  border-radius: 0;
  min-height: 38px;
}

.form-error {
  color: var(--pc-danger-text);
  background: var(--pc-danger-soft);
  border: 1px solid var(--pc-danger-border);
  border-radius: 10px;
  padding: 8px 10px;
  font-weight: 700;
}

.profile-save-feedback {
  border-radius: var(--pc-radius-control);
  padding: 9px 11px;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.4;
}

.profile-save-feedback--success {
  color: var(--pc-success-text);
  background: var(--pc-success-soft);
  border: 1px solid var(--pc-success-border);
  box-shadow: 0 8px 18px rgba(15, 81, 50, 0.1);
}

@media (max-width: 980px) {
  .contacts-grid {
    grid-template-columns: 1fr;
  }

  .media-preview--side {
    grid-template-columns: 1fr;
  }

  .field-row {
    grid-template-columns: 1fr;
  }

  .offer-settings .field-row {
    grid-template-columns: 1fr;
  }

  .panel__header {
    flex-direction: column;
  }

  .documents-uploader__grid,
  .documents-item__grid {
    grid-template-columns: 1fr;
  }

  .documents-upload-area,
  .documents-pending-card,
  .documents-item__body {
    grid-template-columns: 1fr;
  }

  .documents-upload-area {
    display: grid;
  }

  .documents-preview {
    width: 100%;
  }

  .profile__hero {
    flex-direction: column;
    align-items: flex-start;
    padding: 14px 16px;
    gap: 10px;
  }

  .profile__hero-main {
    width: 100%;
    min-width: 0;
  }

  .profile__title {
    font-size: 26px;
    margin: 0;
    line-height: 1.16;
  }

  .profile__subtitle {
    max-width: 100%;
    margin: 0;
    font-size: 13px;
    line-height: 1.32;
  }

  .profile-summary-card {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .profile-summary-card__actions {
    grid-column: 1 / -1;
    justify-self: start;
    justify-content: flex-start;
  }

  .profile-summary-card__public-actions {
    justify-content: flex-start;
  }

  .profile-summary-card__primary-action,
  .profile-summary-card__share-action,
  .profile-summary-card__secondary-action {
    min-width: min(240px, 100%);
  }

  .profile-summary-card__action-helper {
    max-width: min(320px, 100%);
    text-align: left;
  }
}

@media (max-width: 640px) {
  .profile__hero {
    border-radius: var(--radius-md);
    padding: 12px 14px;
    gap: 10px;
  }

  .profile__title {
    font-size: 24px;
    margin: 0;
    line-height: 1.16;
  }

  .profile__subtitle {
    margin: 0;
    font-size: 13px;
    line-height: 1.35;
    max-width: 100%;
  }

  .profile__title {
    font-size: 26px;
    line-height: 1.15;
  }

  .profile-summary-card {
    grid-template-columns: 1fr;
    padding: 12px;
    gap: 12px;
  }

  .profile-summary-card__header {
    align-items: flex-start;
    flex-direction: column;
    gap: 6px;
  }

  .profile-summary-card__actions {
    justify-self: stretch;
    justify-content: stretch;
    align-items: stretch;
  }

  .profile-summary-card__public-actions {
    width: 100%;
    justify-content: stretch;
  }

  .profile-summary-card__primary-action,
  .profile-summary-card__share-action,
  .profile-summary-card__secondary-action {
    width: 100%;
    min-width: 0;
  }

  .profile-summary-card__action-helper {
    max-width: none;
    text-align: left;
  }
}
</style>
