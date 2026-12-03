<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue'
import sampleMap from './assets/sample-map.webp'
import ChatPanel from './components/ChatPanel.vue'

const menus = ['Place', 'Plan'] as const
const activeMenu = ref<(typeof menus)[number]>()
const detailOpen = ref(false)
const chatOpen = ref(false)
const chatMounted = ref(false)
const chatHeight = ref<number>()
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
    :class="{ 'with-chat': chatOpen }"
    :style="chatHeight === undefined ? undefined : { '--chat-height': `${chatHeight}px` }"
  >
    <section class="map" aria-label="샘플 지도">
      <div class="map-art">
        <img :src="sampleMap" alt="" />
        <button
          type="button"
          class="map-pin"
          :aria-expanded="detailOpen"
          aria-controls="place-detail"
          @click="detailOpen = true"
        >
          <span class="pin-dot" aria-hidden="true"></span>
          아침고요수목원
        </button>
      </div>
      <p class="map-caption">샘플 지도 · 경기 가평</p>
    </section>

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

    <aside v-show="activeMenu" id="menu-panel" class="side-panel menu-panel" aria-labelledby="menu-title">
      <header>
        <h2 id="menu-title">{{ activeMenu }}</h2>
        <button class="close-button" type="button" aria-label="메뉴 패널 닫기" @click="activeMenu = undefined">
          <span aria-hidden="true">×</span>
        </button>
      </header>
    </aside>

    <aside v-show="detailOpen" id="place-detail" class="side-panel detail-panel" aria-labelledby="detail-title">
      <header>
        <h2 id="detail-title">아침고요수목원</h2>
        <button class="close-button" type="button" aria-label="장소 상세 닫기" @click="detailOpen = false">
          <span aria-hidden="true">×</span>
        </button>
      </header>
    </aside>

    <ChatPanel v-if="chatMounted" v-show="chatOpen" v-model:height="chatHeight" @close="closeChat" />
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
  --menu-start: calc(var(--rail-width) + var(--space-edge) * 2);
  --side-width: min(21rem, (100% - var(--menu-start) - var(--space-edge)) / 2);
  --chat-panel-height: clamp(min(15rem, 60dvh), var(--chat-height, 15rem), 60dvh);
  position: relative;
  isolation: isolate;
  height: 100dvh;
  overflow: hidden;
}

.map { position: absolute; inset: 0; overflow: hidden; }

.map-art {
  position: absolute;
  top: 50%;
  left: 50%;
  width: max(100vw, 160dvh);
  height: max(100dvh, 62.5vw);
  transform: translate(-50%, -50%);
}

.map-art img { display: block; width: 100%; height: 100%; }

.map-pin {
  position: absolute;
  top: 43%;
  left: 52%;
  display: flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.5rem 0.75rem;
  transform: translate(-50%, -50%);
  border: 1px solid #d8e3ed;
  border-radius: 2rem;
  background: var(--surface);
  color: #213854;
  box-shadow: 0 3px 10px #274b6733;
  font-size: 0.875rem;
  font-weight: 700;
  white-space: nowrap;
}

.map-pin:hover, .map-pin[aria-expanded='true'] { border-color: var(--accent); }

.pin-dot {
  width: 0.7rem;
  height: 0.7rem;
  border: 2px solid var(--accent);
  border-radius: 50%;
  background: #eaf2ff;
}

.map-caption {
  position: absolute;
  bottom: var(--space-edge);
  left: var(--space-edge);
  margin: 0;
  padding: 0.35rem 0.6rem;
  border-radius: 0.375rem;
  background: #fffffff2;
  color: #445666;
  font-size: 0.75rem;
}

.rail, .side-panel {
  position: absolute;
  z-index: 3;
  top: var(--space-edge);
  border: 1px solid var(--border);
  border-radius: 0.875rem;
  background: var(--surface);
  box-shadow: var(--panel-shadow);
}

.rail {
  left: var(--space-edge);
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  width: var(--rail-width);
  padding: 0.75rem 0.375rem 0.5rem;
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

.side-panel {
  bottom: max(5.5rem, calc(var(--space-edge) + 3.75rem));
  width: var(--side-width);
  overflow: auto;
}

.menu-panel { left: var(--menu-start); }
.detail-panel { right: var(--space-edge); }

.side-panel header {
  display: flex;
  flex-wrap: wrap-reverse;
  align-items: center;
  justify-content: space-between;
  gap: 0.25rem;
  padding: 0.75rem;
  border-bottom: 1px solid var(--border);
}

.side-panel h2 { margin: 0; font-size: 1rem; overflow-wrap: anywhere; }

@media (max-width: 104rem) {
  .with-chat .side-panel {
    bottom: calc(var(--chat-panel-height) + var(--space-edge) + 0.75rem);
  }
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
