<script setup lang="ts">
import { computed, reactive } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { useDemoSession } from './auth/demoSession'
import { plannerMenus as menus, type PlannerMenu } from './plannerMenus'
import { findDemoTrip } from './trips/demoTrips'

const route = useRoute()
const { profile } = useDemoSession()
const menusByPlanner = reactive(new Map<string, PlannerMenu | null>())
const showSidebar = computed(() => route.meta.hideSidebar !== true)
const trip = computed(() => findDemoTrip(route.params.tripId))
const isPlanner = computed(() => route.name === 'planner' || route.name === 'trip')
const plannerKey = computed(() => trip.value?.id ?? 'planner')
const activeMenu = computed(() => {
  const selected = menusByPlanner.get(plannerKey.value)
  return selected === undefined && trip.value ? 'Plan' : selected ?? undefined
})

function closeMenu() {
  menusByPlanner.set(plannerKey.value, null)
}

const plannerBindings = computed(() =>
  isPlanner.value ? { activeMenu: activeMenu.value, trip: trip.value, onCloseMenu: closeMenu } : {},
)

function toggleMenu(menu: PlannerMenu) {
  menusByPlanner.set(plannerKey.value, activeMenu.value === menu ? null : menu)
}
</script>

<template>
  <div class="workspace" :class="{ 'workspace--without-sidebar': !showSidebar }">
    <nav v-if="showSidebar" class="rail" aria-label="여행 메뉴">
      <h1 class="wordmark">N-Joy<span>Trip</span></h1>
      <button
        v-for="menu in menus"
        :key="menu"
        type="button"
        class="rail-button"
        :aria-expanded="activeMenu === menu"
        aria-controls="menu-panel"
        @click="toggleMenu(menu)"
      >
        <span :class="['rail-icon', menu.toLowerCase()]" aria-hidden="true"></span>
        {{ menu }}
      </button>
      <RouterLink
        class="profile-button"
        :to="{ name: profile ? 'my-page' : 'login' }"
        :aria-label="profile ? '마이페이지' : '로그인'"
      >
        <img v-if="profile" class="profile-image" :src="profile.avatarUrl" alt="" />
        <span v-else class="profile-icon" aria-hidden="true"></span>
      </RouterLink>
    </nav>

    <RouterView v-slot="{ Component }">
      <KeepAlive include="PlannerView">
        <component :is="Component" :key="isPlanner ? plannerKey : undefined" v-bind="plannerBindings" />
      </KeepAlive>
    </RouterView>
  </div>
</template>

<style>
:root {
  font-family: 'Pretendard', 'Apple SD Gothic Neo', 'Malgun Gothic', system-ui, sans-serif;
  color: #172538;
  background: #edf0e9;
  --surface: #fff;
  --border: #dfe6eb;
  --accent: #1e5ad7;
  --accent-hover: #174dbb;
  --accent-subtle: #eaf2ff;
  --accent-text: #194cac;
  --surface-hover: #edf2f6;
  --surface-field: #f8fafd;
  --surface-disabled: #e9edf1;
  --text-disabled: #5b6573;
  --text-small: 0.875rem;
  --space-panel: 0.875rem;
  --radius-control: 0.625rem;
  --radius-card: 0.75rem;
  --radius-panel: 1rem;
  --panel-shadow: 0 10px 30px rgb(34 55 75 / 14%), 0 2px 5px rgb(34 55 75 / 8%);
}

*, *::before, *::after { box-sizing: border-box; }
body { margin: 0; }
button, input { font: inherit; }
button { cursor: pointer; }

:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.close-button {
  display: grid;
  flex: 0 0 2rem;
  width: 2rem;
  height: 2rem;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: 0.5rem;
  background: transparent;
  color: #4b5c6d;
  font-size: 1.375rem;
  line-height: 1;
}

.close-button:hover { background: var(--surface-hover); }

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>

<style scoped>
.workspace {
  --space-edge: clamp(0.5rem, 2vw, 1.5rem);
  --rail-width: clamp(3.5rem, 8vw, 5rem);
  position: relative;
  isolation: isolate;
  height: 100dvh;
  overflow: hidden;
}

.workspace--without-sidebar { --rail-width: 0px; }

.rail {
  position: absolute;
  z-index: 3;
  inset: 0 auto 0 0;
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  width: var(--rail-width);
  padding: 0.75rem 0.375rem 0.5rem;
  border-right: 1px solid var(--border);
  background: var(--surface);
  box-shadow: var(--panel-shadow);
}

.wordmark {
  margin: 0 0 0.625rem;
  color: #17365c;
  font-size: 0.95rem;
  font-weight: 800;
  line-height: 1.05;
  text-align: center;
}

.wordmark span { display: block; margin-top: 0.15rem; color: var(--accent); font-size: 0.75rem; }

.rail-button {
  display: grid;
  gap: 0.375rem;
  justify-items: center;
  min-height: 3.625rem;
  padding: 0.6rem 0.125rem;
  border: 0;
  border-radius: var(--radius-control);
  background: transparent;
  color: #40546c;
  font-size: var(--text-small);
  font-weight: 650;
}

.rail-button:hover, .rail-button[aria-expanded='true'] { background: var(--accent-subtle); color: var(--accent-text); }

.rail-icon { position: relative; width: 1rem; height: 1rem; border: 1.5px solid currentColor; }
.rail-icon.place { width: 0.875rem; height: 0.875rem; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); }
.rail-icon.place::after { position: absolute; inset: 3px; border: 1px solid currentColor; border-radius: 50%; content: ''; }
.rail-icon.plan { border-radius: 0.2rem; }
.rail-icon.plan::after { position: absolute; inset: 4px 0 0; border-top: 1.5px solid currentColor; content: ''; }

.profile-button {
  display: grid;
  flex: 0 0 auto;
  align-self: center;
  width: 2.75rem;
  height: 2.75rem;
  margin-block: auto 0.75rem;
  place-items: center;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: 50%;
  background: #f3f6fa;
  color: #40546c;
}

.profile-button { overflow: hidden; }
.profile-button:hover, .profile-button[aria-current='page'] { border-color: var(--accent); }

.profile-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.profile-icon {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.125rem;
}

.profile-icon::before, .profile-icon::after {
  border: 1.5px solid currentColor;
  content: '';
}

.profile-icon::before { width: 0.5rem; height: 0.5rem; border-radius: 50%; }
.profile-icon::after { width: 1rem; height: 0.5rem; border-radius: 0.5rem 0.5rem 0.15rem 0.15rem; }
</style>
