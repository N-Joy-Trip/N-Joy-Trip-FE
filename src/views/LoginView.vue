<script setup lang="ts">
import { RouterLink, useRouter } from 'vue-router'
import { useDemoSession } from '../auth/demoSession'
import AccountLayout from '../components/AccountLayout.vue'

const router = useRouter()
const { signIn } = useDemoSession()

function login() {
  signIn()
  return router.replace({ name: 'my-page' })
}
</script>

<template>
  <AccountLayout>
    <h1>로그인</h1>
    <p>데모 계정으로 로그인해 마이페이지를 확인할 수 있어요.</p>
    <button class="login-button" type="button" @click="login">데모 계정으로 로그인</button>
    <RouterLink class="planner-link" :to="{ name: 'planner' }">여행 계획으로 돌아가기</RouterLink>
  </AccountLayout>
</template>

<style scoped>
h1 {
  margin: 0;
  font-size: clamp(1.75rem, 3vw, 2rem);
}

p {
  margin: 0.75rem 0 1.75rem;
  color: #445666;
  line-height: 1.6;
}

.login-button {
  width: 100%;
  min-height: 3rem;
  padding: 0.75rem;
  border: 0;
  border-radius: 0.625rem;
  background: var(--accent);
  color: var(--surface);
  font-weight: 700;
}

.login-button:hover { background: #174dbb; }

.planner-link {
  display: block;
  width: fit-content;
  margin: 1.125rem auto 0;
  color: #315783;
  text-underline-offset: 0.22em;
}
</style>
