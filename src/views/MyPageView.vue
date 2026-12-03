<script setup lang="ts">
import { RouterLink, useRouter } from 'vue-router'
import { useDemoSession } from '../auth/demoSession'
import AccountLayout from '../components/AccountLayout.vue'

const router = useRouter()
const { profile, signOut } = useDemoSession()

function logout() {
  signOut()
  return router.replace({ name: 'planner' })
}
</script>

<template>
  <AccountLayout>
    <h1>마이페이지</h1>
    <div v-if="profile" class="profile-card">
      <img :src="profile.avatarUrl" alt="" />
      <div>
        <h2>{{ profile.name }}</h2>
        <p>데모 계정</p>
      </div>
    </div>
    <div class="actions">
      <RouterLink class="planner-link" :to="{ name: 'planner' }">여행 계획으로</RouterLink>
      <button class="logout-button" type="button" @click="logout">로그아웃</button>
    </div>
  </AccountLayout>
</template>

<style scoped>
h1 {
  margin: 0;
  font-size: clamp(1.75rem, 3vw, 2rem);
}

.profile-card {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-block: 1.5rem;
  padding: 1rem;
  border: 1px solid var(--border);
  border-radius: 0.75rem;
  background: #f5f8fc;
}

.profile-card img { width: 3.75rem; height: 3.75rem; border-radius: 50%; }
.profile-card h2 { margin: 0; font-size: 1.125rem; }
.profile-card p { margin: 0.25rem 0 0; color: #445666; font-size: 0.875rem; }

.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.planner-link { color: #315783; text-underline-offset: 0.22em; }

.logout-button {
  min-height: 2.75rem;
  padding-inline: 0.875rem;
  border: 1px solid var(--border);
  border-radius: 0.625rem;
  background: var(--surface);
  color: #40546c;
  font-weight: 650;
}

.logout-button:hover { background: #edf2f6; }
</style>
