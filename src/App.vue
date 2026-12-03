<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue'
import ChatPanel from './components/ChatPanel.vue'
import SampleMap from './components/SampleMap.vue'
import SidePanel from './components/SidePanel.vue'

const menus = ['Place', 'Plan'] as const
const activeMenu = ref<(typeof menus)[number]>()
const selectedPlace = ref<string>()
const chatOpen = ref(false)
const chatMounted = ref(false)
const chatLauncher = useTemplateRef('chatLauncher')

function toggleMenu(menu: (typeof menus)[number]) {
  activeMenu.value = activeMenu.value === menu ? undefined : menu
}

function openChat() {
  chatMounted.value = true
  chatOpen.value = true
}

async function closeChat() {
  chatOpen.value = false
  await nextTick()
  chatLauncher.value?.focus()
}
</script>

<template>
  <main
    class="workspace"
    :style="{ '--open-panel-count': Number(Boolean(activeMenu)) + Number(Boolean(selectedPlace)) }"
  >
    <SampleMap
      :selected-place="selectedPlace"
      details-panel-id="place-detail"
      @select-place="selectedPlace = $event"
    />

    <nav class="rail" aria-label="여행 메뉴">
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
    </nav>

    <div v-show="activeMenu || selectedPlace" class="side-panels">
      <SidePanel
        v-show="activeMenu"
        id="menu-panel"
        :title="activeMenu ?? ''"
        close-label="메뉴 패널 닫기"
        @close="activeMenu = undefined"
      />

      <SidePanel
        v-show="selectedPlace"
        id="place-detail"
        :title="selectedPlace ?? ''"
        :inset="Boolean(activeMenu)"
        close-label="장소 상세 닫기"
        @close="selectedPlace = undefined"
      />
    </div>

    <ChatPanel v-if="chatMounted" v-show="chatOpen" @close="closeChat" />
    <button
      v-show="!chatOpen"
      ref="chatLauncher"
      class="chat-launcher"
      type="button"
      aria-label="여행 채팅 열기"
      @click="openChat"
    >
      <span class="chat-icon" aria-hidden="true"><span></span></span>
    </button>
  </main>
</template>

<style>
:root {
  font-family: 'Pretendard', 'Apple SD Gothic Neo', 'Malgun Gothic', system-ui, sans-serif;
  color: #172538;
  background: #edf0e9;
  --surface: #fff;
  --border: #dfe6eb;
  --accent: #1e5ad7;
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

.close-button:hover { background: #edf2f6; }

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
  --panel-gap: 0.75rem;
  --side-width: min(21rem, (100vw - var(--rail-width) - max(var(--space-edge), var(--panel-gap))) / 2);
  --open-panel-gap: calc(var(--panel-gap) * max(0, var(--open-panel-count) - 1));
  --left-overlay-width: calc(var(--rail-width) + var(--side-width) * var(--open-panel-count) + var(--open-panel-gap));
  position: relative;
  isolation: isolate;
  height: 100dvh;
  overflow: hidden;
}

.rail, .side-panels {
  position: absolute;
  z-index: 3;
}

.rail {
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
  border-radius: 0.625rem;
  background: transparent;
  color: #40546c;
  font-size: 0.875rem;
  font-weight: 650;
}

.rail-button:hover, .rail-button[aria-expanded='true'] { background: #eaf2ff; color: #194cac; }

.rail-icon { position: relative; width: 1rem; height: 1rem; border: 1.5px solid currentColor; }
.rail-icon.place { width: 0.875rem; height: 0.875rem; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); }
.rail-icon.place::after { position: absolute; inset: 3px; border: 1px solid currentColor; border-radius: 50%; content: ''; }
.rail-icon.plan { border-radius: 0.2rem; }
.rail-icon.plan::after { position: absolute; inset: 4px 0 0; border-top: 1.5px solid currentColor; content: ''; }

.side-panels {
  inset: 0 auto 0 var(--rail-width);
  display: flex;
  gap: var(--panel-gap);
}

.chat-launcher {
  position: absolute;
  z-index: 3;
  right: var(--space-edge);
  bottom: var(--space-edge);
  display: grid;
  width: 3.5rem;
  height: 3.5rem;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: var(--accent);
  color: white;
  box-shadow: 0 6px 18px #1645a54d;
}

.chat-launcher:hover { background: #174dbb; }
.chat-icon { position: relative; display: grid; width: 1.5rem; height: 1.2rem; place-items: center; border: 2px solid currentColor; border-radius: 0.45rem; }
.chat-icon::after { position: absolute; bottom: -0.285rem; left: 0.25rem; width: 0.4rem; height: 0.4rem; transform: skewY(-40deg); border-bottom: 2px solid currentColor; border-left: 2px solid currentColor; background: inherit; content: ''; }
.chat-icon span { width: 0.15rem; height: 0.15rem; border-radius: 50%; background: currentColor; box-shadow: -0.25rem 0 currentColor, 0.25rem 0 currentColor; }
</style>
