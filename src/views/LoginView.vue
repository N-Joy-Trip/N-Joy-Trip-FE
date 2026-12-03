<script setup lang="ts">
import { RouterLink, useRouter } from 'vue-router'
import googleLogo from '../assets/google-g.png'
import { demoLoginEnabled, useDemoSession } from '../auth/demoSession'
import AccountLayout from '../components/AccountLayout.vue'

const router = useRouter()
const { signIn } = useDemoSession()

function login() {
  if (!demoLoginEnabled) return

  signIn()
  return router.replace({ name: 'my-page' })
}
</script>

<template>
  <AccountLayout>
    <p class="wordmark">N-Joy Trip</p>
    <h1>로그인</h1>
    <button
      class="google-button"
      type="button"
      :disabled="!demoLoginEnabled"
      aria-describedby="login-status"
      @click="login"
    >
      <img :src="googleLogo" alt="" width="18" height="18" />
      Google 계정으로 로그인
    </button>
    <p id="login-status" class="login-status">
      {{ demoLoginEnabled ? '개발 미리보기에서는 데모 계정으로 연결됩니다.' : 'Google 로그인 연결을 준비 중입니다.' }}
    </p>
    <RouterLink class="planner-link" :to="{ name: 'planner' }">메인 화면으로 돌아가기</RouterLink>
  </AccountLayout>
</template>

<style scoped>
.wordmark {
  margin: 0 0 0.5rem;
  color: var(--text-muted);
  font-size: var(--text-small);
  font-weight: 750;
}

h1 {
  margin: 0 0 1.75rem;
  font-size: clamp(1.75rem, 3vw, 2rem);
}

.google-button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  min-height: 2.75rem;
  padding: 0.5rem 12px;
  border: 1px solid #747775;
  border-radius: 0.5rem;
  background: #fff;
  color: #1f1f1f;
  font-size: var(--text-small);
  font-weight: 550;
  line-height: 1.4;
}

.google-button img { flex: none; object-fit: contain; }
.google-button:enabled:hover { background: #f3f6fa; }
.google-button:disabled { border-color: var(--border); background: var(--surface-disabled); color: var(--text-disabled); }

.login-status {
  margin: 0.75rem 0 0;
  color: var(--text-muted);
  font-size: var(--text-small);
  line-height: 1.5;
  text-align: center;
}

.planner-link {
  display: block;
  width: fit-content;
  margin: 1.5rem auto 0;
  color: var(--accent-text);
  text-underline-offset: 0.22em;
}
</style>
