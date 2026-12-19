<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router'
import googleLogo from '../assets/google-g.png'
import { useSession } from '../auth/session'
import AccountLayout from '../components/AccountLayout.vue'
import BrandLogo from '../components/BrandLogo.vue'

const route = useRoute()
const { login } = useSession()
</script>

<template>
  <AccountLayout>
    <BrandLogo class="wordmark" />
    <h1>로그인</h1>
    <button
      class="google-button"
      type="button"
      @click="login"
    >
      <img :src="googleLogo" alt="" width="18" height="18" />
      Google 계정으로 로그인
    </button>
    <p v-if="route.query.error" class="login-status" role="alert">Google 로그인에 실패했습니다. 다시 시도해 주세요.</p>
    <RouterLink class="planner-link" :to="{ name: 'planner' }">메인 화면으로 돌아가기</RouterLink>
  </AccountLayout>
</template>

<style scoped>
.wordmark {
  width: 8.5rem;
  margin-bottom: 0.75rem;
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
