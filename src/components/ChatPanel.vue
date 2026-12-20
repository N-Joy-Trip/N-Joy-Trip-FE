<script setup lang="ts">
import { computed, nextTick, reactive, ref, useTemplateRef } from 'vue'
import { RouterLink } from 'vue-router'
import PanelResizeHandle from './PanelResizeHandle.vue'
import { useSession } from '../auth/session'
import { getConversation, mockChatReply, type ChatTurn } from '../chat/chatMock'

const props = defineProps<{ planId?: number; planError?: string; planLoading?: boolean }>()
const emit = defineEmits<{ close: [] }>()

const { member } = useSession()
const draft = ref('')
const conversation = computed(() => {
  if (!member.value || props.planId === undefined) return null
  return reactive(getConversation(member.value.id, props.planId))
})
const turns = computed(() => conversation.value?.turns ?? [])
const pending = computed(() => conversation.value?.pending ?? false)
const panel = useTemplateRef('panel')
const history = useTemplateRef('history')
const input = useTemplateRef('input')
const height = ref<number>()

defineExpose({ focusInput: () => (input.value ?? panel.value)?.focus({ preventScroll: true }) })

async function scrollToLatest() {
  await nextTick()
  if (history.value) history.value.scrollTop = history.value.scrollHeight
}

async function sendMessage() {
  const text = draft.value.trim()
  const room = conversation.value
  if (!room || room.pending || !text) return

  room.pending = true
  const turn = reactive<ChatTurn>({ id: room.turns.length + 1, question: text })
  room.turns.push(turn)
  draft.value = ''
  await scrollToLatest()
  try {
    turn.answer = await mockChatReply()
    await scrollToLatest()
  } finally {
    room.pending = false
  }
}
</script>

<template>
  <section
    id="chat-panel"
    ref="panel"
    class="chat-panel"
    tabindex="-1"
    :style="height === undefined ? undefined : { '--chat-height': `${height}px` }"
    aria-labelledby="chat-title"
  >
    <PanelResizeHandle label="채팅 패널 높이 조절" controls="chat-history" @resize="height = $event" />
    <header class="chat-header">
      <h2 id="chat-title">여행 챗봇</h2>
      <button class="close-button" type="button" aria-label="채팅 닫기" @click="emit('close')">
        <span aria-hidden="true">×</span>
      </button>
    </header>
    <div id="chat-history" ref="history" class="chat-history" role="log" aria-label="채팅 기록">
      <template v-for="turn in turns" :key="turn.id">
        <p class="bubble user"><span class="sr-only">나: </span>{{ turn.question }}</p>
        <p v-if="turn.answer" class="bubble"><span class="sr-only">여행 챗봇: </span>{{ turn.answer }}</p>
      </template>
      <p v-if="pending" class="chat-status" role="status">답변을 준비하고 있어요.</p>
      <div v-if="!member" class="chat-login">
        <p>여행 채팅을 이용하려면 로그인해 주세요.</p>
        <RouterLink :to="{ name: 'login' }">로그인</RouterLink>
      </div>
      <p v-else-if="!conversation" class="chat-status" role="status">
        {{ planError || (planLoading ? '여행을 불러오는 중이에요.' : '채팅하려면 먼저 여행을 선택해 주세요.') }}
      </p>
    </div>
    <form v-if="conversation" class="composer" @submit.prevent="sendMessage">
      <label for="chat-input" class="sr-only">메시지</label>
      <input id="chat-input" ref="input" v-model="draft" :disabled="pending" maxlength="2000" placeholder="어떤 여행을 생각하고 있나요?" />
      <button class="primary-action" type="submit" :disabled="pending || !draft.trim()">보내기</button>
    </form>
  </section>
</template>

<style scoped>
.chat-login { display: grid; justify-items: start; gap: 0.75rem; }
.chat-login p { margin: 0; }
.chat-login a { font-weight: 650; }
</style>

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


.chat-status { margin: 0; font-size: var(--text-small); color: var(--text-muted); }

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
