<script setup lang="ts">
import { nextTick, onUnmounted, ref, useTemplateRef } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { uploadProfileImage } from '../api/upload'
import { useSession } from '../auth/session'
import MyPlans from '../components/MyPlans.vue'

const router = useRouter()
const { member, updateProfile, logout } = useSession()
const isEditing = ref(false)
const nickname = ref('')
const selectedImage = ref<File | null>(null)
const previewUrl = ref<string | null>(null)
const pending = ref(false)
const error = ref('')
const nameInput = useTemplateRef('nameInput')

function clearPreview() {
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
  previewUrl.value = null
  selectedImage.value = null
}

onUnmounted(clearPreview)

async function startEditing() {
  clearPreview()
  nickname.value = member.value?.nickname ?? ''
  error.value = ''
  isEditing.value = true
  await nextTick()
  nameInput.value?.focus()
}

function selectImage(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size === 0 || file.size > 2 * 1024 * 1024) {
    clearPreview()
    error.value = 'JPG, PNG, WebP 이미지만 2MB 이하로 선택해 주세요.'
    input.value = ''
    return
  }
  clearPreview()
  selectedImage.value = file
  previewUrl.value = URL.createObjectURL(file)
  nickname.value = member.value?.nickname ?? ''
  isEditing.value = true
  error.value = ''
}

function cancelEditing() {
  clearPreview()
  isEditing.value = false
}

async function save() {
  const value = nickname.value.trim()
  if (!/^[가-힣a-zA-Z0-9 _-]{2,20}$/.test(value)) {
    error.value = '닉네임은 2~20자의 한글, 영문, 숫자, 공백, 밑줄, 하이픈만 사용할 수 있어요.'
    return
  }
  if (value === member.value?.nickname && !selectedImage.value) {
    cancelEditing()
    return
  }
  pending.value = true
  error.value = ''
  try {
    const imageUrl = selectedImage.value ? await uploadProfileImage(selectedImage.value) : null
    await updateProfile(value, imageUrl)
    cancelEditing()
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '프로필을 저장하지 못했습니다.'
  } finally {
    pending.value = false
  }
}

async function signOut() {
  pending.value = true
  error.value = ''
  try {
    await logout()
    await router.replace({ name: 'planner' })
  } catch {
    error.value = '로그아웃하지 못했습니다. 다시 시도해 주세요.'
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <main class="my-page">
    <div class="page-content">
      <header class="page-header">
        <RouterLink class="back-link" :to="{ name: 'planner' }" aria-label="메인 화면으로 돌아가기" />
        <h1>마이페이지</h1>
      </header>

      <section v-if="member" class="profile-section" aria-labelledby="profile-title">
        <div class="section-heading">
          <h2 id="profile-title">내 정보</h2>
          <button v-if="!isEditing" class="secondary-button" type="button" @click="startEditing">프로필 수정</button>
        </div>
        <div v-if="!isEditing" class="profile-summary">
          <img v-if="member.imageUrl" :src="member.imageUrl" alt="" class="profile-avatar" />
          <span v-else class="profile-avatar profile-avatar-fallback" aria-hidden="true">{{ member.nickname.charAt(0) }}</span>
          <dl class="profile-fields">
            <div><dt>닉네임</dt><dd>{{ member.nickname }}</dd></div>
          </dl>
        </div>
        <form v-else class="profile-form" @submit.prevent="save">
          <div class="profile-summary">
            <img v-if="previewUrl || member.imageUrl" :src="previewUrl || member.imageUrl || ''" alt="프로필 이미지 미리보기" class="profile-avatar" />
            <span v-else class="profile-avatar profile-avatar-fallback" aria-hidden="true">{{ member.nickname.charAt(0) }}</span>
            <div class="profile-field">
              <label for="profile-photo">프로필 사진</label>
              <input id="profile-photo" type="file" accept="image/jpeg,image/png,image/webp" @change="selectImage" />
              <p class="field-hint">JPG, PNG, WebP · 2MB 이하</p>
            </div>
          </div>
          <div class="profile-field">
            <label for="profile-name">닉네임</label>
            <input id="profile-name" ref="nameInput" v-model="nickname" minlength="2" maxlength="20" required />
          </div>
          <p v-if="error" class="error" role="alert">{{ error }}</p>
          <div class="form-actions">
            <button class="secondary-button" type="button" :disabled="pending" @click="cancelEditing">취소</button>
            <button class="primary-action" type="submit" :disabled="pending">저장</button>
          </div>
        </form>
      </section>
      <MyPlans v-if="member" />
      <p v-if="error && !isEditing" class="error" role="alert">{{ error }}</p>
      <footer class="page-footer">
        <RouterLink v-if="member?.role === 'ADMIN'" :to="{ name: 'attraction-admin' }">관광지 관리</RouterLink>
        <button class="logout-button" type="button" :disabled="pending" @click="signOut">로그아웃</button>
      </footer>
    </div>
  </main>
</template>

<style scoped>
.my-page { position: absolute; inset: 0; overflow: auto; background: var(--canvas); }
.page-content { display: flex; flex-direction: column; width: min(calc(100% - 2rem), 59rem); min-height: 100%; margin-inline: auto; padding-block: clamp(1.25rem, 4vw, 3rem); }
.page-header { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 1.75rem; }
.back-link { display: grid; flex: 0 0 2.75rem; height: 2.75rem; place-items: center; border-radius: var(--radius-control); color: var(--text-muted); }
.back-link::before { width: 0.7rem; height: 0.7rem; transform: rotate(45deg); border-bottom: 2px solid currentColor; border-left: 2px solid currentColor; content: ''; }
.back-link:hover { background: var(--surface-hover); }
h1 { margin: 0; font-size: clamp(1.85rem, 4vw, 2.5rem); }
h2 { margin: 0; font-size: 1.25rem; }
.profile-section { padding: clamp(1rem, 3vw, 1.75rem); border: 1px solid var(--border); border-radius: var(--radius-panel); background: var(--surface); }
.section-heading, .form-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; justify-content: space-between; }
.profile-summary { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem 1.5rem; margin-top: 1rem; }
.profile-avatar { display: grid; width: 4.75rem; height: 4.75rem; flex: none; place-items: center; border-radius: 50%; object-fit: cover; }
.profile-avatar-fallback { background: var(--surface-hover); color: var(--text-muted); font-size: 1.25rem; font-weight: 700; }
.profile-fields { display: grid; gap: 0.625rem; margin: 0; }
.profile-fields > div { display: grid; grid-template-columns: 4rem minmax(0, 1fr); gap: 0.5rem; }
dt, .field-hint { color: var(--text-muted); }
dd, .field-hint, .error { margin: 0; overflow-wrap: anywhere; }
.field-hint { font-size: var(--text-small); }
.profile-form { display: grid; gap: 1rem; }
.profile-field { display: grid; min-width: 0; gap: 0.375rem; }
.profile-form label { font-weight: 650; }
.profile-form input { max-width: 100%; color: inherit; }
.profile-form input[type='file']::file-selector-button { margin-inline-end: 0.5rem; padding: 0.375rem 0.625rem; border: 1px solid var(--border); border-radius: 0.375rem; background: var(--canvas); color: var(--text-muted); font: inherit; cursor: pointer; }
.profile-form input:not([type='file']) { width: min(100%, 21rem); min-height: 2.75rem; padding-inline: 0.75rem; border: 1px solid var(--border); border-radius: 0.5rem; background: var(--surface-field); }
.form-actions { justify-content: flex-end; }
.secondary-button, .primary-action { min-height: 2.75rem; padding-inline: 0.875rem; border: 1px solid var(--border-strong); border-radius: var(--radius-control); }
.secondary-button { background: var(--surface); color: var(--text-muted); font-weight: 650; }
.secondary-button:hover { background: var(--surface-hover); }
.primary-action { border-color: var(--accent); }
.error { color: var(--danger-text); }
.page-footer { display: flex; align-items: center; gap: 0.875rem; margin-top: auto; padding-top: 2rem; }
.logout-button { min-height: 2.75rem; padding: 0 0.5rem; border: 0; border-radius: 0.5rem; background: transparent; color: var(--text-muted); }
.logout-button:hover { text-decoration: underline; }
</style>
