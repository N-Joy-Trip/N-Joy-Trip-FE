<script setup lang="ts">
import { VueDatePicker, type ModelValue } from '@vuepic/vue-datepicker'
import '@vuepic/vue-datepicker/dist/main.css'
import { ko } from 'date-fns/locale'
import { computed, ref, watch } from 'vue'
import type { PlanInput } from '../trips/plans'

const props = defineProps<{
  initial?: PlanInput
  submitLabel: string
  save: (input: PlanInput) => Promise<void>
}>()
const emit = defineEmits<{ cancel: [] }>()

const title = ref('')
const dates = ref<string[] | null>(null)
const pending = ref(false)
const error = ref('')
const input = computed<PlanInput>(() => ({
  title: title.value.trim(),
  startDate: dates.value?.[0] ?? null,
  endDate: dates.value?.[1] ?? null,
}))
const changed = computed(() => !props.initial || title.value !== props.initial.title
  || input.value.startDate !== props.initial.startDate || input.value.endDate !== props.initial.endDate)

function reset() {
  const plan = props.initial
  title.value = plan?.title ?? ''
  dates.value = plan?.startDate && plan.endDate ? [plan.startDate, plan.endDate] : null
  error.value = ''
}

watch(() => [props.initial?.title, props.initial?.startDate, props.initial?.endDate], reset, { immediate: true })

function cancel() {
  if (props.initial) reset()
  else emit('cancel')
}

function selectDates(value: ModelValue) {
  if (value === null) {
    dates.value = null
  } else if (Array.isArray(value) && typeof value[0] === 'string') {
    dates.value = [value[0], typeof value[1] === 'string' ? value[1] : value[0]]
  }
}

async function submit() {
  if (pending.value || !changed.value) return

  if (!input.value.title) {
    error.value = '여행 제목을 입력해 주세요.'
    return
  }

  pending.value = true
  error.value = ''
  try {
    await props.save(input.value)
    reset()
  } catch (failure) {
    error.value = failure instanceof Error ? failure.message : '여행 플랜을 저장하지 못했어요.'
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <form class="plan-form" @submit.prevent="submit">
    <label>
      여행 제목
      <input v-model="title" required maxlength="100" placeholder="여행 제목을 입력하세요" :disabled="pending" />
    </label>
    <div class="date-field">
      <span>여행 일자</span>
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
        :disabled="pending"
        placeholder="여행 날짜 선택"
        @update:model-value="selectDates"
      />
    </div>
    <p v-if="error" class="plan-error" role="alert">{{ error }}</p>
    <div v-if="changed" class="form-actions">
      <button type="button" :disabled="pending" @click="cancel">취소</button>
      <button class="primary-action" type="submit" :disabled="pending">{{ pending ? '저장 중…' : submitLabel }}</button>
    </div>
  </form>
</template>

<style scoped>
.plan-form { display: grid; gap: 1rem; }
label, .date-field { display: grid; min-width: 0; gap: 0.375rem; color: var(--text-muted); font-size: var(--text-small); font-weight: 700; }
input {
  width: 100%;
  min-width: 0;
  min-height: 2.75rem;
  padding-inline: 0.75rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-control);
  background: var(--surface-field);
  color: var(--text);
  font-size: 1rem;
  font-weight: 650;
}
:global(:root .dp--theme-light) {
  --dp-input-padding: 0.675rem 0.75rem 0.675rem 2.125rem;
  --dp-background-color: var(--surface-field);
  --dp-text-color: var(--text);
  --dp-border-color: var(--border-strong);
  --dp-border-color-hover: var(--accent);
  --dp-border-color-focus: var(--accent);
  --dp-menu-border-color: var(--border);
  --dp-hover-color: var(--surface-hover);
  --dp-hover-text-color: var(--text);
  --dp-icon-color: var(--text-muted);
  --dp-secondary-color: var(--text-muted);
  --dp-primary-color: var(--accent);
  --dp-primary-text-color: var(--on-accent);
  --dp-border-radius: var(--radius-control);
  --dp-range-between-dates-background-color: var(--accent-subtle);
}
.form-actions { display: flex; justify-content: flex-end; gap: 0.5rem; }
button { min-height: 2.5rem; padding-inline: 0.875rem; border: 1px solid var(--border); border-radius: var(--radius-control); }
button:not(.primary-action) { background: var(--surface); color: var(--text-muted); }
button:not(.primary-action):enabled:hover { background: var(--surface-hover); }
.plan-error { margin: 0; color: var(--danger-text); }
</style>
