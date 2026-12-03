<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue'
import ChatPanel from '../components/ChatPanel.vue'
import SampleMap from '../components/SampleMap.vue'
import SidePanel from '../components/SidePanel.vue'
import type { PlannerMenu } from '../plannerMenus'

defineProps<{ activeMenu?: PlannerMenu }>()
const emit = defineEmits<{ 'close-menu': [] }>()

const selectedPlace = ref<string>()
const chatOpen = ref(false)
const chatMounted = ref(false)
const chatLauncher = useTemplateRef('chatLauncher')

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
    class="planner"
    :style="{ '--open-panel-count': Number(Boolean(activeMenu)) + Number(Boolean(selectedPlace)) }"
  >
    <SampleMap
      :selected-place="selectedPlace"
      details-panel-id="place-detail"
      @select-place="selectedPlace = $event"
    />

    <div v-show="activeMenu || selectedPlace" class="side-panels">
      <SidePanel
        v-show="activeMenu"
        id="menu-panel"
        :title="activeMenu ?? ''"
        close-label="메뉴 패널 닫기"
        @close="emit('close-menu')"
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

<style scoped>
.planner {
  --panel-gap: 0.75rem;
  --side-width: min(21rem, (100vw - var(--rail-width) - max(var(--space-edge), var(--panel-gap))) / 2);
  --open-panel-gap: calc(var(--panel-gap) * max(0, var(--open-panel-count) - 1));
  --left-overlay-width: calc(var(--rail-width) + var(--side-width) * var(--open-panel-count) + var(--open-panel-gap));
  position: absolute;
  inset: 0;
}

.side-panels {
  position: absolute;
  z-index: 3;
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
