<script setup lang="ts">
import { computed, nextTick, ref, useId, useTemplateRef } from 'vue'
import type { PlanEntry } from '../trips/tripPlan'
import PlacePhoto from './PlacePhoto.vue'

const props = defineProps<{
  entry: PlanEntry
  saveNote: (note: string) => Promise<void>
  dateOptions: readonly { date: string; label: string }[]
  currentDate?: string
  detailsPanelId: string
  detailsOpen: boolean
  canMoveUp: boolean
  canMoveDown: boolean
}>()
const emit = defineEmits<{
  'assign-date': [date?: string]
  reorder: [direction: -1 | 1]
  remove: []
  'open-details': []
  'drag-move': [event: PointerEvent]
  'drag-end': [event: PointerEvent]
  'drag-cancel': []
}>()

const formId = useId()
const dateChoicesId = useId()
const memoOpen = ref(false)
const dateChoicesOpen = ref(false)
const draft = ref('')
const memoSaving = ref(false)
const memoError = ref('')
const dateChoices = useTemplateRef('dateChoices')
const dragHandle = useTemplateRef('dragHandle')
const memoInput = useTemplateRef('memoInput')
const memoButton = useTemplateRef('memoButton')
let pointerStart: { id: number; x: number; y: number } | undefined
let didDrag = false
const otherDates = computed(() => props.dateOptions.filter((day) => day.date !== props.currentDate))
const canMove = computed(() => Boolean(props.currentDate || otherDates.value.length || props.canMoveUp || props.canMoveDown))

async function closeMemo() {
  memoOpen.value = false
  await nextTick()
  memoButton.value?.focus()
}

async function toggleMemo() {
  if (memoSaving.value) return
  if (memoOpen.value) return closeMemo()
  memoError.value = ''

  draft.value = props.entry.note
  memoOpen.value = true
  await nextTick()
  memoInput.value?.focus()
}

async function saveMemo() {
  if (memoSaving.value) return
  memoSaving.value = true
  memoError.value = ''
  try {
    await props.saveNote(draft.value)
    await closeMemo()
  } catch (failure) {
    memoError.value = failure instanceof Error ? failure.message : '메모를 저장하지 못했어요.'
  } finally {
    memoSaving.value = false
  }
}

function closeDateChoices() {
  dateChoicesOpen.value = false
  dragHandle.value?.focus()
}

async function toggleDateChoices(event: MouseEvent) {
  if (event.detail > 0 && didDrag) return
  if (dateChoicesOpen.value) return closeDateChoices()

  dateChoicesOpen.value = true
  await nextTick()
  dateChoices.value?.querySelector('button')?.focus()
}

function startDrag(event: PointerEvent) {
  if (event.button !== 0 || !event.isPrimary) return

  didDrag = false
  pointerStart = { id: event.pointerId, x: event.clientX, y: event.clientY }
  const handle = event.currentTarget as HTMLElement
  handle.setPointerCapture(event.pointerId)
}

function moveDrag(event: PointerEvent) {
  if (pointerStart?.id !== event.pointerId) return
  if (!didDrag && Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) < 5) return

  didDrag = true
  emit('drag-move', event)
}

function finishDrag(event: PointerEvent) {
  if (pointerStart?.id !== event.pointerId) return
  pointerStart = undefined
  if (didDrag) emit('drag-end', event)
}

function cancelDrag() {
  if (!pointerStart) return
  pointerStart = undefined
  if (didDrag) emit('drag-cancel')
}
</script>

<template>
  <div class="place-card">
    <div class="place-summary">
      <button
        v-if="canMove"
        ref="dragHandle"
        class="drag-handle"
        type="button"
        :aria-label="entry.place.name + ' 이동'"
        :aria-expanded="dateChoicesOpen"
        :aria-controls="dateChoicesId"
        title="드래그하거나 눌러 날짜와 순서 변경"
        @click="toggleDateChoices"
        @pointerdown="startDrag"
        @pointermove="moveDrag"
        @pointerup="finishDrag"
        @lostpointercapture="cancelDrag"
        @keydown.esc="cancelDrag"
      >
        <span aria-hidden="true"></span>
      </button>
      <PlacePhoto class="thumbnail" :url="entry.place.imageUrl" />
      <div class="place-info">
        <button
          class="place-title"
          type="button"
          :aria-controls="detailsPanelId"
          :aria-expanded="detailsOpen"
          @click="emit('open-details')"
        >
          {{ entry.place.name }}
        </button>
        <p>{{ entry.place.address ?? entry.place.area }}</p>
      </div>
      <div class="card-actions">
        <button
          class="remove-button"
          type="button"
          :aria-label="entry.place.name + ' 일정에서 제거'"
          title="일정에서 제거"
          @click="emit('remove')"
        >
          <span aria-hidden="true">×</span>
        </button>
        <button
          ref="memoButton"
          class="memo-button"
          type="button"
          :class="{ 'has-note': entry.note }"
          :aria-label="entry.place.name + ' 메모'"
          :aria-expanded="memoOpen"
          :aria-controls="formId"
          @click="toggleMemo"
        >
          메모
        </button>
      </div>
    </div>

    <div v-show="dateChoicesOpen && canMove" :id="dateChoicesId" ref="dateChoices" class="date-choices" @keydown.esc="closeDateChoices">
      <button v-if="canMoveUp" type="button" @click="emit('reorder', -1)">위로 이동</button>
      <button v-if="canMoveDown" type="button" @click="emit('reorder', 1)">아래로 이동</button>
      <button v-for="day in otherDates" :key="day.date" type="button" @click="emit('assign-date', day.date)">
        {{ day.label }}
      </button>
      <button v-if="currentDate" type="button" @click="emit('assign-date', undefined)">날짜 미지정</button>
    </div>

    <form v-show="memoOpen" :id="formId" class="memo-form" @submit.prevent="saveMemo">
      <label class="sr-only" :for="formId + '-text'">{{ entry.place.name }} 메모 내용</label>
      <textarea :id="formId + '-text'" ref="memoInput" v-model="draft" :disabled="memoSaving" maxlength="2000" rows="3" placeholder="이 장소에 대한 메모" />
      <p v-if="memoError" role="alert">{{ memoError }}</p>
      <div class="memo-actions">
        <button type="button" :disabled="memoSaving" @click="closeMemo">취소</button>
        <button class="primary-action" type="submit" :disabled="memoSaving">{{ memoSaving ? '저장 중…' : '저장' }}</button>
      </div>
    </form>
  </div>
</template>

<style scoped>
.place-card {
  padding: 0.625rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-card);
  background: var(--surface);
}

.place-summary {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: start;
  gap: 0.5rem;
}

.place-summary:has(.drag-handle) { grid-template-columns: auto auto minmax(0, 1fr) auto; }

.drag-handle {
  display: grid;
  align-self: center;
  width: 1.25rem;
  height: 2.125rem;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: 0.375rem;
  background: transparent;
  color: var(--text-muted);
  cursor: grab;
  touch-action: none;
  user-select: none;
}

.drag-handle:hover { background: var(--accent-subtle); color: var(--accent-text); }
.drag-handle:active { cursor: grabbing; }
.drag-handle span {
  width: 0.5rem;
  height: 0.75rem;
  background: radial-gradient(circle, currentColor 1px, transparent 1.25px) 0 0 / 4px 4px;
  pointer-events: none;
}

.thumbnail { --place-photo-height: 3rem; width: 3rem; border-radius: 0.375rem; }
.place-info { align-self: center; overflow-wrap: anywhere; }
.place-title {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--accent-text);
  font-size: 0.9375rem;
  font-weight: 700;
  text-align: start;
  overflow-wrap: anywhere;
}

.place-title:hover { text-decoration: underline; }
.place-info p { margin: 0.25rem 0 0; color: var(--text-muted); font-size: 0.8125rem; line-height: 1.4; }

.card-actions { display: grid; justify-items: end; gap: 0.125rem; }
.memo-button, .memo-actions button, .date-choices button {
  min-height: 2.125rem;
  padding-inline: 0.5rem;
  border: 1px solid var(--border);
  border-radius: 0.5rem;
  background: var(--surface);
  color: var(--text-muted);
  font-size: var(--text-small);
  white-space: nowrap;
}

.remove-button {
  width: 1.75rem;
  min-height: 1.5rem;
  padding: 0;
  border: 0;
  border-radius: 0.375rem;
  background: transparent;
  color: var(--text-muted);
  font-size: 1.125rem;
  line-height: 1;
}

.remove-button:hover, .remove-button:focus-visible { background: var(--danger-subtle); color: var(--danger-text); }

@media (hover: hover) {
  .place-card:not(:hover):not(:focus-within) .remove-button { opacity: 0; pointer-events: none; }
}

.memo-button:hover, .memo-button[aria-expanded='true'], .memo-button.has-note {
  border-color: var(--border-strong);
  background: var(--accent-subtle);
  color: var(--accent-text);
}

.memo-form, .date-choices { margin-top: 0.75rem; }
.memo-form textarea {
  max-width: 100%;
  padding: 0.5rem;
  border: 1px solid var(--border);
  border-radius: 0.5rem;
  background: var(--surface);
  color: inherit;
  font: inherit;
  font-size: var(--text-small);
}

.memo-form textarea { display: block; width: 100%; resize: vertical; }
.memo-actions { display: flex; justify-content: flex-end; gap: 0.375rem; margin-top: 0.5rem; }
.memo-actions button:not(.primary-action):hover { background: var(--surface-hover); }
.date-choices { display: flex; flex-wrap: wrap; gap: 0.375rem; }
.date-choices button:hover { background: var(--accent-subtle); color: var(--accent-text); }

@media (max-width: 35rem) {
  .place-summary { grid-template-columns: auto minmax(0, 1fr); }
  .place-summary:has(.drag-handle) { grid-template-columns: auto auto minmax(0, 1fr); }
  .card-actions { grid-column: 1 / -1; justify-self: end; grid-auto-flow: column; align-items: center; }
}
</style>
