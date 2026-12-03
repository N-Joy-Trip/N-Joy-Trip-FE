<script setup lang="ts">
import { VueDatePicker, type ModelValue } from '@vuepic/vue-datepicker'
import '@vuepic/vue-datepicker/dist/main.css'
import { ko } from 'date-fns/locale'
import { onDeactivated, onBeforeUnmount, ref, useId, useTemplateRef } from 'vue'
import type { Place } from '../places/demoPlaces'
import type { PlanCalendar, PlanEntry, TravelDates } from '../trips/tripPlan'
import PlanPlaceCard from './PlanPlaceCard.vue'

const props = defineProps<{
  calendar: PlanCalendar
  scrollContainer: HTMLElement | null
  detailsPanelId: string
  selectedPlaceId?: string
}>()
const emit = defineEmits<{
  'save-note': [entryId: string, note: string]
  'move-entry': [entryId: string, date: string, beforeEntryId?: string]
  'remove-entry': [entryId: string]
  'open-details': [place: Place]
  'highlight-day': [date?: string]
}>()
const title = defineModel<string>('title', { required: true })
const dates = defineModel<TravelDates>('dates', { required: true })
const titleId = useId()
const panel = useTemplateRef('panel')
const draggedEntry = ref<PlanEntry>()
const dropTarget = ref<{ date: string; beforeEntryId?: string }>()
const moveStatus = ref('')
let pointer: { x: number; y: number } | undefined
let scrollFrame = 0

function updateDates(value: ModelValue) {
  if (value === null) {
    dates.value = null
    return
  }
  if (Array.isArray(value) && typeof value[0] === 'string') {
    dates.value = [value[0], typeof value[1] === 'string' ? value[1] : value[0]]
  }
}

function moveEntry(entry: PlanEntry, date: string, beforeEntryId?: string) {
  const day = props.calendar.days.find((item) => item.date === date)
  if (!day) return

  emit('move-entry', entry.id, date, beforeEntryId)
  moveStatus.value = entry.date === date
    ? entry.place.name + '의 방문 순서를 변경했습니다.'
    : entry.place.name + '을(를) ' + day.label + ' 일정으로 옮겼습니다.'
}

function reorderEntry(date: string | undefined, entries: readonly PlanEntry[], index: number, direction: -1 | 1) {
  const entry = entries[index]
  if (!date || !entry || !entries[index + direction]) return

  const before = entries[direction === -1 ? index - 1 : index + 2]
  moveEntry(entry, date, before?.id)
}

function clearDrag() {
  draggedEntry.value = undefined
  dropTarget.value = undefined
  pointer = undefined
  cancelAnimationFrame(scrollFrame)
  scrollFrame = 0
}

function positionAtPoint(x: number, y: number) {
  const section = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-plan-date]')
  const date = section?.dataset.planDate
  if (!section || !date || !panel.value?.contains(section)) return

  for (const card of section.querySelectorAll<HTMLElement>('[data-plan-entry]')) {
    const id = card.dataset.planEntry
    if (!id || id === draggedEntry.value?.id) continue

    const bounds = card.getBoundingClientRect()
    if (y < bounds.top + bounds.height / 2) return { date, beforeEntryId: id }
  }

  return { date }
}

function scrollNearEdge() {
  scrollFrame = 0
  const scroller = props.scrollContainer
  if (!scroller || !pointer) return

  const bounds = scroller.getBoundingClientRect()
  const { x, y } = pointer
  if (x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom) return

  const edge = 48
  const direction = y < bounds.top + edge ? -1 : y > bounds.bottom - edge ? 1 : 0
  if (!direction) return

  const before = scroller.scrollTop
  scroller.scrollTop += direction * 8
  if (scroller.scrollTop !== before) {
    dropTarget.value = positionAtPoint(x, y)
    scrollFrame = requestAnimationFrame(scrollNearEdge)
  }
}

function dragPlace(entry: PlanEntry, event: PointerEvent) {
  draggedEntry.value = entry
  pointer = { x: event.clientX, y: event.clientY }
  dropTarget.value = positionAtPoint(pointer.x, pointer.y)
  if (!scrollFrame) scrollFrame = requestAnimationFrame(scrollNearEdge)
}

function finishDrag(event: PointerEvent) {
  const target = positionAtPoint(event.clientX, event.clientY)
  if (target && draggedEntry.value) moveEntry(draggedEntry.value, target.date, target.beforeEntryId)
  clearDrag()
}

function resetInteraction() {
  clearDrag()
  emit('highlight-day')
}

onDeactivated(resetInteraction)
onBeforeUnmount(resetInteraction)
</script>

<template>
  <div ref="panel" class="plan-panel">
    <div class="plan-fields">
      <label class="field-label" :for="titleId">여행 제목</label>
      <input :id="titleId" v-model="title" class="title-input" placeholder="여행 제목을 입력하세요" />
      <p class="field-label date-label">여행 일자</p>
      <VueDatePicker
        :model-value="dates"
        model-type="yyyy-MM-dd"
        range
        :locale="ko"
        :time-config="{ enableTimePicker: false }"
        :formats="{ input: 'yyyy. MM. dd.' }"
        :action-row="{ selectBtnLabel: '적용', cancelBtnLabel: '취소' }"
        :aria-labels="{ input: '여행 일자', menu: '여행 일자 선택', nextMonth: '다음 달', prevMonth: '이전 달', clearInput: '여행 일자 지우기' }"
        :teleport="true"
        placeholder="여행 날짜 선택"
        @update:model-value="updateDates"
      />
    </div>

    <p v-if="!calendar.sections.length" class="empty-day">여행 날짜를 선택하고 장소를 일정에 추가해 보세요.</p>

    <p class="sr-only" role="status">{{ moveStatus }}</p>
    <section
      v-for="section in calendar.sections"
      :key="section.day?.date ?? 'unscheduled'"
      class="plan-day"
      :data-plan-date="section.day?.date"
      :class="{
        'can-drop': draggedEntry && section.day,
        'is-drop-target': dropTarget && dropTarget.date === section.day?.date,
      }"
    >
      <div
        v-if="section.day"
        class="day-heading"
        tabindex="0"
        @pointerenter="emit('highlight-day', section.day.date)"
        @pointerleave="emit('highlight-day')"
        @focus="emit('highlight-day', section.day.date)"
        @blur="emit('highlight-day')"
      >
        <h3>Day {{ section.day.number }}</h3>
        <time :datetime="section.day.date">{{ section.day.label }}</time>
      </div>
      <h3 v-else>날짜 미지정</h3>
      <ol
        v-if="section.entries.length"
        class="day-places"
        :class="{ 'insert-at-end': dropTarget && dropTarget.date === section.day?.date && !dropTarget.beforeEntryId }"
      >
        <li
          v-for="(entry, index) in section.entries"
          :key="entry.id"
          :data-plan-entry="entry.id"
          :class="{ 'insert-before': dropTarget?.beforeEntryId === entry.id }"
        >
          <PlanPlaceCard
            :entry="entry"
            :class="{ 'is-dragging': draggedEntry?.id === entry.id }"
            :date-options="calendar.days"
            :current-date="section.day?.date"
            :can-move-up="Boolean(section.day && index > 0)"
            :can-move-down="Boolean(section.day && index < section.entries.length - 1)"
            :details-panel-id="detailsPanelId"
            :details-open="selectedPlaceId === entry.place.id"
            @save-note="emit('save-note', entry.id, $event)"
            @assign-date="moveEntry(entry, $event)"
            @reorder="reorderEntry(section.day?.date, section.entries, index, $event)"
            @remove="emit('remove-entry', entry.id)"
            @open-details="emit('open-details', entry.place)"
            @drag-move="dragPlace(entry, $event)"
            @drag-end="finishDrag"
            @drag-cancel="clearDrag"
          />
        </li>
      </ol>
      <p v-else class="empty-day">추가한 장소가 없어요.</p>
    </section>
  </div>
</template>

<style scoped>
.plan-panel { padding: var(--space-panel); }
.plan-fields { padding-bottom: 1.125rem; border-bottom: 1px solid var(--border); }
.field-label { display: block; margin: 0 0 0.375rem; color: var(--text-muted); font-size: var(--text-small); font-weight: 700; }
.date-label { margin-top: 0.875rem; }

.title-input {
  width: 100%;
  min-height: 2.75rem;
  padding-inline: 0.75rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-control);
  background: var(--surface-field);
  color: inherit;
  font-weight: 650;
}

:global(:root .dp--theme-light) {
  --dp-border-radius: var(--radius-control);
  --dp-input-padding: 0.675rem 0.75rem 0.675rem 2.125rem;
  --dp-background-color: var(--surface-field);
  --dp-border-color: var(--border-strong);
  --dp-border-color-hover: var(--accent);
  --dp-border-color-focus: var(--accent);
  --dp-menu-border-color: var(--border);
  --dp-text-color: var(--text);
  --dp-hover-color: var(--surface-hover);
  --dp-hover-text-color: var(--text);
  --dp-hover-icon-color: var(--text);
  --dp-icon-color: var(--text-muted);
  --dp-secondary-color: var(--text-muted);
  --dp-primary-color: var(--accent);
  --dp-primary-text-color: var(--on-accent);
  --dp-disabled-color: var(--surface-disabled);
  --dp-range-between-dates-background-color: var(--accent-subtle);
  --dp-range-between-dates-text-color: var(--text);
}

.plan-day { margin-top: 1.25rem; }
.plan-day.can-drop { outline: 1px dashed var(--border-strong); outline-offset: 4px; border-radius: var(--radius-control); }
.plan-day.is-drop-target { outline: 2px solid var(--accent); background: var(--accent-subtle); }
.is-dragging { opacity: 0.55; }
.plan-day h3 { margin: 0; font-size: 1.0625rem; }
.plan-day :is(h3, time) { font-variant-numeric: tabular-nums; }
.plan-day time { display: block; margin-top: 0.125rem; color: var(--text-muted); font-size: var(--text-small); }
.empty-day { margin: 0.75rem 0 0; color: var(--text-muted); font-size: var(--text-small); line-height: 1.5; }

.day-places {
  position: relative;
  display: grid;
  gap: 0.5rem;
  margin: 0.625rem 0 0 0.1875rem;
  padding: 0 0 0 0.75rem;
  border-left: 1px solid var(--border);
  list-style: none;
}

.day-places > li { position: relative; min-width: 0; }
.insert-before::after, .insert-at-end::after {
  position: absolute;
  inset-inline: 0;
  height: 2px;
  border-radius: 1px;
  background: var(--accent);
  pointer-events: none;
  content: '';
}

.insert-before::after { top: -0.3125rem; }
.insert-at-end::after { bottom: -0.3125rem; left: 0.75rem; }
.day-places > li::before {
  position: absolute;
  top: 1.125rem;
  left: -0.9375rem;
  width: 0.375rem;
  height: 0.375rem;
  border-radius: 50%;
  background: var(--border-strong);
  content: '';
}
</style>
