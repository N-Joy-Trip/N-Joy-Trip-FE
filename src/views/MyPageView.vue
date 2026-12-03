<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, useTemplateRef } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import {
  avatarMimeTypes,
  maxAvatarBytes,
  maxProfileNameLength,
  useDemoSession,
} from '../auth/demoSession'
import { demoTrips } from '../trips/demoTrips'

const router = useRouter()
const { profile, signOut, updateProfile } = useDemoSession()
const isEditing = ref(false)
const draftName = ref('')
const draftAvatar = ref('')
const photoError = ref('')
const saveError = ref('')
const photoLoading = ref(false)
const nameInput = useTemplateRef('nameInput')
const editButton = useTemplateRef('editButton')
let avatarReader: FileReader | undefined

function stopReadingAvatar() {
  avatarReader?.abort()
  avatarReader = undefined
  photoLoading.value = false
}

onBeforeUnmount(stopReadingAvatar)

async function startEditing() {
  if (!profile.value) return
  draftName.value = profile.value.name
  draftAvatar.value = profile.value.avatarUrl
  photoError.value = ''
  saveError.value = ''
  isEditing.value = true
  await nextTick()
  nameInput.value?.focus()
}

async function endEditing() {
  stopReadingAvatar()
  isEditing.value = false
  await nextTick()
  editButton.value?.focus()
}

function selectAvatar(event: Event) {
  const input = event.currentTarget as HTMLInputElement
  const file = input.files?.[0]
  stopReadingAvatar()
  photoError.value = ''
  if (!file) return
  if (!avatarMimeTypes.includes(file.type) || file.size > maxAvatarBytes) {
    photoError.value = '1MB 이하의 JPG, PNG, WebP 이미지를 선택해 주세요.'
    input.value = ''
    return
  }

  const reader = new FileReader()
  avatarReader = reader
  photoLoading.value = true
  reader.onload = async () => {
    const url = reader.result
    if (typeof url !== 'string') return

    const image = new Image()
    image.src = url
    try {
      await image.decode()
      if (avatarReader === reader) draftAvatar.value = url
    } catch {
      if (avatarReader === reader) photoError.value = '이미지를 열 수 없습니다. 다른 사진을 선택해 주세요.'
    } finally {
      if (avatarReader === reader) stopReadingAvatar()
    }
  }
  reader.onerror = () => {
    if (avatarReader !== reader) return
    photoError.value = '사진을 읽을 수 없습니다. 다시 선택해 주세요.'
    stopReadingAvatar()
  }
  reader.readAsDataURL(file)
}

function saveProfile() {
  if (photoLoading.value) return
  if (!draftName.value.trim()) {
    saveError.value = '닉네임을 입력해 주세요.'
    nameInput.value?.focus()
    return
  }
  if (!updateProfile({ name: draftName.value, avatarUrl: draftAvatar.value })) {
    saveError.value = '프로필을 저장하지 못했습니다. 브라우저 저장 공간을 확인해 주세요.'
    return
  }
  void endEditing()
}

function logout() {
  stopReadingAvatar()
  signOut()
  return router.replace({ name: 'planner' })
}
</script>

<template>
  <main class="my-page">
    <div class="page-content">
      <header class="page-header">
        <RouterLink class="back-link" :to="{ name: 'planner' }" aria-label="메인 화면으로 돌아가기" />
        <h1>마이페이지</h1>
      </header>

      <section v-if="profile" class="profile-section" aria-labelledby="profile-title">
        <div class="section-heading">
          <h2 id="profile-title">내 정보</h2>
          <button v-if="!isEditing" ref="editButton" class="secondary-button" type="button" @click="startEditing">
            프로필 수정
          </button>
        </div>

        <div v-if="!isEditing" class="profile-summary">
          <img class="avatar" :src="profile.avatarUrl" alt="" />
          <dl class="profile-fields">
            <div><dt>닉네임</dt><dd>{{ profile.name }}</dd></div>
            <div><dt>이메일</dt><dd>{{ profile.email }}</dd></div>
          </dl>
        </div>

        <form v-else class="profile-form" @submit.prevent="saveProfile">
          <div class="photo-field">
            <img class="avatar" :src="draftAvatar" alt="" />
            <div>
              <label for="profile-photo">프로필 사진</label>
              <input
                id="profile-photo"
                type="file"
                :accept="avatarMimeTypes.join(',')"
                @change="selectAvatar"
              />
              <p class="field-hint">JPG, PNG, WebP · 1MB 이하</p>
              <p v-if="photoError" class="field-error" role="alert">{{ photoError }}</p>
            </div>
          </div>
          <div class="name-field">
            <label for="profile-name">닉네임</label>
            <input id="profile-name" ref="nameInput" v-model="draftName" :maxlength="maxProfileNameLength" required />
          </div>
          <div class="read-only-email">
            <span>이메일</span>
            <p>{{ profile.email }}</p>
          </div>
          <p v-if="saveError" class="field-error" role="alert">{{ saveError }}</p>
          <div class="form-actions">
            <button class="secondary-button" type="button" @click="endEditing">취소</button>
            <button class="primary-button" type="submit" :disabled="photoLoading">저장</button>
          </div>
        </form>
      </section>

      <section class="trips-section" aria-labelledby="trips-title">
        <h2 id="trips-title">내 여행</h2>
        <ul class="trip-list">
          <li v-for="trip in demoTrips" :key="trip.id">
            <RouterLink class="trip-card" :to="{ name: 'trip', params: { tripId: trip.id } }">
              <span class="trip-status" :class="trip.status">{{ trip.status === 'draft' ? '작성 중' : '완성' }}</span>
              <h3>{{ trip.title }}</h3>
              <p>{{ trip.destination }} · {{ trip.dateLabel }}</p>
            </RouterLink>
          </li>
        </ul>
      </section>

      <footer class="page-footer">
        <button class="logout-button" type="button" @click="logout">로그아웃</button>
      </footer>
    </div>
  </main>
</template>

<style scoped>
.my-page {
  position: absolute;
  inset: 0;
  overflow: auto;
  background: #f3f6fa;
}

.page-content {
  display: flex;
  flex-direction: column;
  width: min(calc(100% - 2rem), 59rem);
  min-height: 100%;
  margin-inline: auto;
  padding-block: clamp(1.25rem, 4vw, 3rem);
}

.page-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 1.75rem;
}

.back-link {
  display: grid;
  flex: 0 0 2.75rem;
  height: 2.75rem;
  place-items: center;
  border-radius: var(--radius-control);
  color: #40546c;
}

.back-link::before {
  width: 0.7rem;
  height: 0.7rem;
  transform: rotate(45deg);
  border-bottom: 2px solid currentColor;
  border-left: 2px solid currentColor;
  content: '';
}

.back-link:hover { background: #e6edf5; }

.section-heading, .form-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  justify-content: space-between;
}

h1 { margin: 0; font-size: clamp(1.85rem, 4vw, 2.5rem); }
h2 { margin: 0; font-size: 1.25rem; }

.profile-section {
  padding: clamp(1rem, 3vw, 1.75rem);
  border: 1px solid var(--border);
  border-radius: var(--radius-panel);
  background: var(--surface);
}

.profile-summary, .photo-field {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem 1.5rem;
  margin-top: 1rem;
}

.avatar {
  width: 4.75rem;
  height: 4.75rem;
  border-radius: 50%;
  object-fit: cover;
}

.profile-fields {
  display: grid;
  gap: 0.625rem;
  margin: 0;
}

.profile-fields > div {
  display: grid;
  grid-template-columns: 4rem minmax(0, 1fr);
  gap: 0.5rem;
}

dt, .read-only-email span { color: #526278; }
dd { margin: 0; overflow-wrap: anywhere; }

.profile-form { display: grid; gap: 1rem; }

.photo-field > div, .name-field, .read-only-email {
  display: grid;
  min-width: 0;
  gap: 0.375rem;
}

.profile-form label { font-weight: 650; }

.profile-form input {
  max-width: 100%;
  width: fit-content;
  color: inherit;
}

.profile-form input[type='file']::file-selector-button {
  margin-inline-end: 0.5rem;
  padding: 0.375rem 0.625rem;
  border: 1px solid var(--border);
  border-radius: 0.375rem;
  background: #f3f6fa;
  color: #315783;
  font: inherit;
  cursor: pointer;
}

.name-field input {
  width: min(100%, 21rem);
  min-height: 2.75rem;
  padding-inline: 0.75rem;
  border: 1px solid var(--border);
  border-radius: 0.5rem;
}

.field-hint, .field-error, .read-only-email p {
  margin: 0;
  overflow-wrap: anywhere;
}

.field-hint { color: #526278; font-size: var(--text-small); }
.field-error { color: #a12722; }

.form-actions { justify-content: flex-end; }

.secondary-button, .primary-button {
  min-height: 2.75rem;
  padding-inline: 0.875rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  background: var(--surface);
  color: #40546c;
  font-weight: 650;
}

.secondary-button:hover { background: var(--surface-hover); }
.primary-button { border-color: var(--accent); background: var(--accent); color: white; }
.primary-button:enabled:hover { border-color: var(--accent-hover); background: var(--accent-hover); }
.primary-button:disabled {
  border-color: var(--surface-disabled);
  background: var(--surface-disabled);
  color: var(--text-disabled);
  cursor: default;
}

.trips-section { margin-top: 2rem; }

.trip-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
  gap: 1rem;
  margin: 1rem 0 0;
  padding: 0;
  list-style: none;
}

.trip-card {
  display: block;
  height: 100%;
  padding: 1.25rem;
  border: 1px solid var(--border);
  border-radius: 0.875rem;
  background: var(--surface);
  color: inherit;
  text-decoration: none;
}

.trip-card:hover { border-color: var(--accent); }
.trip-card h3 { margin: 0.75rem 0 0.375rem; font-size: 1.125rem; }
.trip-card p { margin: 0; color: #526278; }

.trip-status {
  display: inline-block;
  padding: 0.25rem 0.5rem;
  border-radius: 0.375rem;
  font-size: var(--text-small);
  font-weight: 650;
}

.trip-status.draft { background: #e8f0ff; color: #2454a3; }
.trip-status.complete { background: #e4f2e9; color: #246041; }

.page-footer {
  margin-top: auto;
  padding-top: 2rem;
}

.logout-button {
  min-height: 2.75rem;
  padding: 0 0.5rem;
  border: 0;
  border-radius: 0.5rem;
  background: transparent;
  color: #526278;
}

.logout-button:hover { text-decoration: underline; }
</style>
