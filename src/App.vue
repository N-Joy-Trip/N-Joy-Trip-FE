<script setup lang="ts">
import { computed, reactive, ref, watch, watchEffect } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { useSession } from './auth/session'
import BrandLogo from './components/BrandLogo.vue'
import { plannerMenus as menus, type PlannerMenu } from './plannerMenus'
import { parsePlanId } from './trips/plans'

const themeKey = 'njoy.theme.v1'

function readTheme(): 'light' | 'dark' {
  try {
    return localStorage.getItem(themeKey) === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

const theme = ref(readTheme())
const themeAction = computed(() => theme.value === 'dark' ? '라이트 모드' : '다크 모드')

watchEffect(() => {
  document.documentElement.dataset.theme = theme.value
})

function toggleTheme() {
  theme.value = theme.value === 'light' ? 'dark' : 'light'
  try {
    localStorage.setItem(themeKey, theme.value)
  } catch {
    // Keep the selected theme for this visit when storage is unavailable.
  }
}

const route = useRoute()
const { member } = useSession()
const menusByPlanner = reactive(new Map<string, PlannerMenu>())
const showSidebar = computed(() => route.meta.hideSidebar !== true)
const planId = computed(() => parsePlanId(route.params.tripId))
const isPlanner = computed(() => route.name === 'planner' || route.name === 'trip')
const plannerKey = computed(() => `${member.value?.id ?? 'guest'}:${planId.value ?? 'main'}`)
const activeMenu = computed(() => menusByPlanner.get(plannerKey.value) ?? 'Plan')

watch([() => route.name, planId], ([name]) => {
  if (name === 'trip' || name === 'planner') {
    menusByPlanner.set(plannerKey.value, 'Plan')
  }
})

function closeMenu() {
  menusByPlanner.delete(plannerKey.value)
}

const plannerBindings = computed(() =>
  isPlanner.value ? { activeMenu: activeMenu.value, planId: planId.value, onCloseMenu: closeMenu } : {},
)

function toggleMenu(menu: PlannerMenu) {
  menusByPlanner.set(plannerKey.value, activeMenu.value === menu ? 'Plan' : menu)
}
</script>

<template>
  <div class="workspace" :class="{ 'workspace--without-sidebar': !showSidebar }">
    <nav v-if="showSidebar" class="rail" aria-label="여행 메뉴">
      <h1 class="wordmark"><BrandLogo /></h1>
      <button
        v-for="menu in menus"
        :key="menu"
        type="button"
        class="rail-button"
        :data-menu="menu"
        :aria-expanded="activeMenu === menu"
        aria-controls="menu-panel"
        @click="toggleMenu(menu)"
      >
        <span class="rail-icon-tile" aria-hidden="true">
          <span :class="['rail-icon', menu.toLowerCase()]"></span>
        </span>
        {{ menu }}
      </button>
      <div class="rail-footer">
        <button class="rail-button theme-button" type="button" :aria-label="`${themeAction}로 전환`" @click="toggleTheme">
          <span class="rail-icon-tile" aria-hidden="true">
            <svg width="1.125rem" height="1.125rem" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <template v-if="theme === 'dark'">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
              </template>
              <path v-else d="M20.8 14.2A9 9 0 0 1 9.8 3.2a9 9 0 1 0 11 11Z" />
            </svg>
          </span>
          <span>{{ themeAction }}</span>
        </button>
        <RouterLink
          class="profile-button"
          :to="{ name: member ? 'my-page' : 'login' }"
          :aria-label="member ? '마이페이지' : '로그인'"
        >
          <img v-if="member?.imageUrl" :src="member.imageUrl" alt="" class="profile-photo" />
          <span v-else-if="member" class="profile-initial" aria-hidden="true">{{ member.nickname.charAt(0) }}</span>
          <span v-else class="profile-icon" aria-hidden="true"></span>
        </RouterLink>
      </div>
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
  color-scheme: light;
  font-family: 'Pretendard', 'Apple SD Gothic Neo', 'Malgun Gothic', system-ui, sans-serif;
  color: var(--text);
  background: var(--canvas);
  --canvas: #f2f5f8;
  --surface: #fff;
  --text: #172538;
  --text-muted: #536476;
  --border: #d5dee7;
  --border-strong: #8699ad;
  --accent: #1e5ad7;
  --accent-hover: #174dbb;
  --accent-subtle: #eaf2ff;
  --accent-text: #194cac;
  --on-accent: #fff;
  --surface-hover: #edf2f6;
  --rail-highlight: #f2f7ff;
  --surface-field: #f8fafd;
  --surface-disabled: #e9edf1;
  --text-disabled: #5b6573;
  --danger-text: #982e27;
  --danger-subtle: #fcecea;
  --success-text: #246041;
  --success-subtle: #e4f2e9;
  --map-selection: #d91855;
  --place-icon: #c2263c;
  --plan-icon: #6aa62a;
  --place-selection-fill: #fffdf7;
  --place-selection-edge: #fbab01;
  --text-small: 0.875rem;
  --space-panel: 0.875rem;
  --radius-control: 0.625rem;
  --radius-card: 0.75rem;
  --radius-panel: 1rem;
  --panel-shadow: 0 10px 30px rgb(34 55 75 / 14%), 0 2px 5px rgb(34 55 75 / 8%);
  --motion-fast: 160ms;
  --motion-standard: cubic-bezier(0.2, 0, 0.2, 1);
}

:root[data-theme='dark'] {
  color-scheme: dark;
  --canvas: #101821;
  --surface: #1d2836;
  --text: #f1f5fa;
  --text-muted: #b8c6d6;
  --border: #3d5063;
  --border-strong: #8195ad;
  --accent: #9ab9ff;
  --accent-hover: #b4caff;
  --accent-subtle: #2b426d;
  --accent-text: #b7ceff;
  --on-accent: #122542;
  --surface-hover: #303f51;
  --rail-highlight: #3c5069;
  --surface-field: #17212e;
  --surface-disabled: #344355;
  --text-disabled: #bec8d6;
  --danger-text: #ffb4ad;
  --danger-subtle: #502e31;
  --success-text: #a6e1ba;
  --success-subtle: #233f35;
  --map-selection: #ff7aa3;
  --place-icon: #ff8994;
  --place-selection-fill: #3b3425;
  --panel-shadow: 0 10px 30px rgb(0 0 0 / 38%), 0 2px 5px rgb(0 0 0 / 24%);
}

@media (prefers-reduced-motion: reduce) {
  :root { --motion-fast: 0ms; }
}

*, *::before, *::after { box-sizing: border-box; }
body { margin: 0; }
button, input { font: inherit; }
button { cursor: pointer; }
button:disabled { cursor: default; }

::placeholder { color: var(--text-muted); opacity: 1; }

a { color: var(--accent-text); }

.primary-action {
  border-color: var(--accent);
  background: var(--accent);
  color: var(--on-accent);
  font-weight: 650;
}

.primary-action:enabled:hover {
  border-color: var(--accent-hover);
  background: var(--accent-hover);
}

.primary-action:disabled {
  border-color: var(--surface-disabled);
  background: var(--surface-disabled);
  color: var(--text-disabled);
}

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
  color: var(--text-muted);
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
}

.rail-button {
  --rail-icon-color: var(--text);
  display: grid;
  align-content: center;
  gap: 0.25rem;
  justify-items: center;
  min-height: 3.625rem;
  padding: 0.6rem 0.125rem;
  border: 0;
  border-radius: var(--radius-control);
  background: transparent;
  color: var(--text);
  font-size: var(--text-small);
  font-weight: 500;
}

.rail-button[data-menu='Place'] { --rail-icon-color: var(--place-icon); }
.rail-button[data-menu='Plan'] { --rail-icon-color: var(--plan-icon); }

.rail-button:hover {
  background: var(--surface-hover);
}

.rail-button:active, .rail-button[aria-expanded='true'] {
  background: var(--rail-highlight);
  box-shadow: inset 0 0 0 1.5px var(--rail-icon-color);
}

.rail-icon-tile {
  display: grid;
  width: 1.875rem;
  height: 1.875rem;
  place-items: center;
  color: var(--rail-icon-color);
}

.rail-icon { position: relative; width: 1rem; height: 1rem; border: 2px solid currentColor; }
.rail-icon.place { width: 0.875rem; height: 0.875rem; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); }
.rail-icon.place::after { position: absolute; inset: 2.5px; border: 1.5px solid currentColor; border-radius: 50%; content: ''; }
.rail-icon.plan { border-radius: 0.2rem; }
.rail-icon.plan::after { position: absolute; inset: 4px 0 0; border-top: 2px solid currentColor; content: ''; }

.rail-footer {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-block: auto 0.75rem;
}

.theme-button { font-size: 0.75rem; }

.profile-button {
  display: grid;
  flex: 0 0 auto;
  align-self: center;
  width: 2.75rem;
  height: 2.75rem;
  place-items: center;
  padding: 0;
  border: 1px solid var(--accent-subtle);
  border-radius: 50%;
  background: var(--accent-subtle);
  color: var(--accent-text);
}

.profile-button { overflow: hidden; }
.profile-button:hover, .profile-button[aria-current='page'] { border-color: var(--accent); }

.profile-initial { font-size: 1rem; font-weight: 700; }
.profile-photo { width: 100%; height: 100%; object-fit: cover; }

.profile-icon {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.125rem;
}

.profile-icon::before, .profile-icon::after {
  border: 2px solid currentColor;
  content: '';
}

.profile-icon::before { width: 0.5rem; height: 0.5rem; border-radius: 50%; }
.profile-icon::after { width: 1rem; height: 0.5rem; border-radius: 0.5rem 0.5rem 0.15rem 0.15rem; }
</style>
