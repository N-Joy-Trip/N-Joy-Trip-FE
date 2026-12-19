<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import AccountLayout from '../components/AccountLayout.vue'
import BrandLogo from '../components/BrandLogo.vue'
import { useSession } from '../auth/session'

const router = useRouter()
const { onboard } = useSession()
const nickname = ref('')
const pending = ref(false)
const error = ref('')

async function submit() {
  const value = nickname.value.trim()
  if (!/^[가-힣a-zA-Z0-9 _-]{2,20}$/.test(value)) {
    error.value = '닉네임은 2~20자의 한글, 영문, 숫자, 공백, 밑줄, 하이픈만 사용할 수 있어요.'
    return
  }
  pending.value = true
  error.value = ''
  try {
    await onboard(value)
    await router.replace({ name: 'planner' })
  } catch {
    error.value = '닉네임을 저장하지 못했습니다. 다시 로그인하거나 다른 닉네임을 입력해 주세요.'
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <AccountLayout>
    <BrandLogo class="wordmark" />
    <h1>닉네임 설정</h1>
    <p>여행에서 사용할 이름을 정해 주세요.</p>
    <form @submit.prevent="submit">
      <label for="nickname">닉네임</label>
      <input id="nickname" v-model="nickname" minlength="2" maxlength="20" required autocomplete="nickname" />
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button class="primary-action" type="submit" :disabled="pending">시작하기</button>
    </form>
  </AccountLayout>
</template>

<style scoped>
.wordmark { width: 8.5rem; }
h1 { margin: 1rem 0 0.5rem; }
p { color: var(--text-muted); }
form { display: grid; gap: 0.75rem; margin-top: 1.5rem; }
input { width: 100%; min-height: 2.75rem; padding: 0.75rem; border: 1px solid var(--border); border-radius: var(--radius-control); background: var(--surface); color: var(--text); }
button { min-height: 2.75rem; border: 0; border-radius: var(--radius-control); }
.error { margin: 0; color: var(--danger-text); }
</style>
