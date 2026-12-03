<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue'
import { defaultChatHistory, type ChatMessage } from '../trips/demoTrips'

const props = defineProps<{ initialMessages?: readonly ChatMessage[] }>()
const emit = defineEmits<{ close: [] }>()

const messages = ref([...(props.initialMessages ?? defaultChatHistory)])
const draft = ref('')
const panel = useTemplateRef('panel')
const handle = useTemplateRef('handle')
const history = useTemplateRef('history')
const input = useTemplateRef('input')
const height = ref<number>()
let drag: { pointerId: number; startY: number; startHeight: number } | undefined

defineExpose({ focusInput: () => input.value?.focus({ preventScroll: true }) })

function setHeight(requested: number) {
  height.value = Math.min(window.innerHeight, Math.max(0, requested))
}

function startDrag(event: PointerEvent) {
  if (event.button !== 0 || !panel.value || !handle.value) return

  drag = {
    pointerId: event.pointerId,
    startY: event.clientY,
    startHeight: panel.value.getBoundingClientRect().height,
  }
  handle.value.setPointerCapture(event.pointerId)
}

function resize(event: PointerEvent) {
  if (drag?.pointerId !== event.pointerId) return
  setHeight(drag.startHeight + drag.startY - event.clientY)
}

function stopDrag(event: PointerEvent) {
  if (drag?.pointerId === event.pointerId) drag = undefined
}

function resizeWithKeyboard(event: KeyboardEvent) {
  if (!panel.value) return

  const current = panel.value.getBoundingClientRect().height
  switch (event.key) {
    case 'ArrowUp': setHeight(current + 32); break
    case 'ArrowDown': setHeight(current - 32); break
    case 'Home': setHeight(0); break
    case 'End': setHeight(Infinity); break
    default: return
  }
  event.preventDefault()
}

async function sendMessage() {
  const text = draft.value.trim()
  if (!text) return

  messages.value.push({ id: messages.value.length + 1, role: 'user', text })
  draft.value = ''
  await nextTick()
  if (history.value) history.value.scrollTop = history.value.scrollHeight
}
</script>

<template>
  <section
    id="chat-panel"
    ref="panel"
    class="chat-panel"
    :style="height === undefined ? undefined : { '--chat-height': `${height}px` }"
    aria-labelledby="chat-title"
  >
    <div
      ref="handle"
      class="chat-handle"
      role="separator"
      tabindex="0"
      aria-label="채팅 패널 높이 조절"
      aria-controls="chat-history"
      @pointerdown="startDrag"
      @pointermove="resize"
      @lostpointercapture="stopDrag"
      @keydown="resizeWithKeyboard"
    ></div>
    <header class="chat-header">
      <h2 id="chat-title">여행 채팅</h2>
      <button class="close-button" type="button" aria-label="채팅 닫기" @click="emit('close')">
        <span aria-hidden="true">×</span>
      </button>
    </header>
    <div id="chat-history" ref="history" class="chat-history" role="log" aria-label="채팅 기록">
      <p v-for="message in messages" :key="message.id" class="bubble" :class="message.role">
        <span class="sr-only">{{ message.role === 'user' ? '나' : '여행 챗봇' }}: </span>
        {{ message.text }}
      </p>
    </div>
    <form class="composer" @submit.prevent="sendMessage">
      <label for="chat-input" class="sr-only">메시지</label>
      <input id="chat-input" ref="input" v-model="draft" placeholder="어떤 여행을 생각하고 있나요?" />
      <button class="primary-action" type="submit" :disabled="!draft.trim()">보내기</button>
    </form>
  </section>
</template>

<style scoped>
.chat-panel {
  position: absolute;
  z-index: 4;
  right: var(--chat-edge);
  bottom: var(--chat-edge);
  display: grid;
  grid-template-rows: auto auto minmax(0, 1fr) auto;
  width: min(28rem, calc(100% - 2 * var(--chat-edge)));
  height: clamp(min(15rem, 60dvh), var(--chat-height, 15rem), 60dvh);
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--radius-panel);
  background: var(--surface);
  box-shadow: var(--panel-shadow);
}

.chat-handle {
  display: grid;
  height: 1.125rem;
  place-items: center;
  cursor: ns-resize;
  touch-action: none;
  user-select: none;
}

.chat-handle::after {
  width: 2.25rem;
  height: 0.25rem;
  border-radius: 1rem;
  background: var(--border-strong);
  content: '';
}

.chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 0.875rem 0.375rem 1rem;
  border-bottom: 1px solid var(--border);
}

h2 { margin: 0; font-size: 1rem; }

.chat-history {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  overflow: auto;
  overscroll-behavior: contain;
  padding: 0.75rem 1rem;
}

.bubble {
  align-self: flex-start;
  max-width: 88%;
  margin: 0;
  padding: 0.5rem 0.75rem;
  border-radius: 0.75rem;
  background: var(--surface-hover);
  font-size: var(--text-small);
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.bubble.user { align-self: flex-end; background: var(--accent-subtle); }

.composer {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding: 0.625rem 0.875rem;
  border-top: 1px solid var(--border);
  background: var(--surface);
}

.composer input {
  flex: 1 1 10ch;
  min-width: 0;
  padding: 0.55rem 0.75rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-control);
  background: var(--surface-field);
  color: inherit;
}

.composer button {
  margin-inline-start: auto;
  padding: 0.5rem 0.75rem;
  border: 0;
  border-radius: var(--radius-control);
}
</style>
