<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { RouterLink } from 'vue-router'
import ChatProposalCard from './ChatProposalCard.vue'
import ChatRecommendations from './ChatRecommendations.vue'
import type { Place } from '../places/place'
import PanelResizeHandle from './PanelResizeHandle.vue'
import { useSession } from '../auth/session'
import { loadChatMessages, postChatMessage, waitForChatAnswer, type ChatMessage } from '../chat/chatApi'

const props = defineProps<{
  open: boolean
  planId?: number
  planError?: string
  planLoading?: boolean
  refreshItinerary: (planId: number) => void
}>()
const emit = defineEmits<{ close: []; 'open-attraction': [place: Place] }>()

const { member } = useSession()
const draft = ref('')
const turns = ref<ChatMessage[]>([])
const nextCursor = ref<number | null>(null)
const loading = ref(false)
const sending = ref(false)
const error = ref('')
const canChat = computed(() => Boolean(member.value) && props.planId !== undefined)
const pendingMessage = computed(() => turns.value.find(turn => turn.status === 'PENDING' || turn.status === 'PROCESSING'))
const pending = computed(() => sending.value || Boolean(pendingMessage.value))
const composerDisabled = computed(() => pending.value || loading.value)
const panel = useTemplateRef('panel')
const history = useTemplateRef('history')
const input = useTemplateRef('input')
const height = ref<number>()
let session: AbortController | undefined
let answerStream: AbortController | undefined

defineExpose({ focusInput: () => (input.value ?? panel.value)?.focus({ preventScroll: true }) })

watch(() => [props.open, props.planId, member.value?.id], (_, __, onCleanup) => {
  const controller = new AbortController()
  session = controller
  onCleanup(() => controller.abort())
  turns.value = []
  nextCursor.value = null
  loading.value = false
  sending.value = false
  error.value = ''
  if (props.open && canChat.value) void loadHistory()
}, { immediate: true })

async function scrollToLatest() {
  await nextTick()
  if (history.value) history.value.scrollTop = history.value.scrollHeight
}

function followAnswer(planId: number, messageId: number, signal: AbortSignal) {
  answerStream?.abort()
  answerStream = new AbortController()
  const streamSignal = AbortSignal.any([signal, answerStream.signal])
  waitForChatAnswer(planId, messageId, streamSignal, progress => {
    const message = turns.value.find(turn => turn.id === progress.messageId)
    if (!message) return
    message.answer = progress.answer
    void scrollToLatest()
  }, result => {
    const message = turns.value.find(turn => turn.id === result.messageId)
    if (!message) return
    message.proposalId = result.proposalId ?? null
    message.recommendations = result.recommendations ?? []
    message.status = result.status
    message.answer = result.answer
    void scrollToLatest()
  }, () => { error.value = '답변 연결이 끊겼어요. 채팅을 다시 불러와 주세요.' })
}

async function loadHistory(before?: number) {
  const { planId } = props
  const signal = session?.signal
  if (planId === undefined || !signal || loading.value) return
  loading.value = true
  error.value = ''
  const previousHeight = history.value?.scrollHeight ?? 0
  try {
    const page = await loadChatMessages(planId, signal, before)
    if (signal.aborted) return
    nextCursor.value = page.nextCursor
    if (before !== undefined) {
      turns.value.unshift(...page.content.reverse())
      await nextTick()
      if (!signal.aborted && history.value) history.value.scrollTop += history.value.scrollHeight - previousHeight
      return
    }
    answerStream?.abort()
    turns.value = page.content.reverse()
    const message = pendingMessage.value
    if (message) followAnswer(planId, message.id, signal)
    await scrollToLatest()
  } catch (cause) {
    if (!signal.aborted) error.value = cause instanceof Error ? cause.message : '채팅을 불러오지 못했어요.'
  } finally {
    if (!signal.aborted) loading.value = false
  }
}

async function sendMessage() {
  const text = draft.value.trim()
  const { planId } = props
  const signal = session?.signal
  if (planId === undefined || !signal || composerDisabled.value || !text) return
  sending.value = true
  error.value = ''
  try {
    const message = await postChatMessage(planId, text, signal)
    if (signal.aborted) return
    turns.value.push(message)
    draft.value = ''
    followAnswer(planId, message.id, signal)
    await scrollToLatest()
  } catch (cause) {
    if (!signal.aborted) error.value = cause instanceof Error ? cause.message : '메시지를 보내지 못했어요.'
  } finally {
    if (!signal.aborted) sending.value = false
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
      <button v-if="nextCursor !== null" class="history-action" type="button" :disabled="loading"
        @click="loadHistory(nextCursor)">이전 대화</button>
      <template v-for="turn in turns" :key="turn.id">
        <p class="bubble user"><span class="sr-only">나: </span>{{ turn.question }}</p>
        <p v-if="turn.answer" class="bubble" :aria-hidden="turn.status !== 'COMPLETED' || undefined">
          <span class="sr-only">여행 챗봇: </span>{{ turn.answer }}
        </p>
        <p v-else-if="turn.status === 'FAILED'" class="chat-status">답변을 만들지 못했어요. 다시 질문해 주세요.</p>
        <ChatRecommendations
          v-if="turn.status === 'COMPLETED' && turn.recommendations?.length"
          :recommendations="turn.recommendations"
          @open-attraction="emit('open-attraction', $event)"
        />
        <ChatProposalCard
          v-if="planId !== undefined && turn.status === 'COMPLETED' && turn.proposalId != null"
          :key="turn.proposalId"
          :plan-id="planId"
          :proposal-id="turn.proposalId"
          :refresh-itinerary="refreshItinerary"
        />
      </template>
      <div v-if="error" class="chat-status" role="alert">
        {{ error }} <button class="history-action" type="button" @click="loadHistory()">다시 불러오기</button>
      </div>
      <p v-else-if="pending && !pendingMessage?.answer" class="chat-status" role="status">답변을 준비하고 있어요.</p>
      <div v-if="!member" class="chat-login">
        <p>여행 채팅을 이용하려면 로그인해 주세요.</p>
        <RouterLink :to="{ name: 'login' }">로그인</RouterLink>
      </div>
      <p v-else-if="!canChat" class="chat-status" role="status">
        {{ planError || (planLoading ? '여행을 불러오는 중이에요.' : '채팅하려면 먼저 여행을 선택해 주세요.') }}
      </p>
    </div>
    <form v-if="canChat" class="composer" @submit.prevent="sendMessage">
      <label for="chat-input" class="sr-only">메시지</label>
      <input id="chat-input" ref="input" v-model="draft" :disabled="composerDisabled" maxlength="2000" placeholder="어떤 여행을 생각하고 있나요?" />
      <button class="primary-action" type="submit" :disabled="composerDisabled || !draft.trim()">보내기</button>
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


.history-action { align-self: center; cursor: pointer; }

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
  white-space: pre-wrap;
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
