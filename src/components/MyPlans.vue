<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { createPlan, deletePlan, listPlans, type PlanInput, type TripPlan } from '../trips/plans'
import PlanForm from './PlanForm.vue'

const plans = ref<TripPlan[]>([])
const page = ref(0)
const hasMore = ref(false)
const loading = ref(false)
const creating = ref(false)
const deleting = ref<number>()
const error = ref('')
const dateFormatter = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeZone: 'UTC' })

onMounted(() => load())

function tripDates(plan: TripPlan) {
  if (!plan.startDate || !plan.endDate) return '날짜 미지정'
  const start = new Date(plan.startDate)
  const end = new Date(plan.endDate)
  if (plan.startDate === plan.endDate) return dateFormatter.format(start)
  return dateFormatter.formatRange(start, end)
}

async function load(next = 0) {
  if (loading.value) return
  loading.value = true
  error.value = ''
  try {
    const result = await listPlans(next)
    plans.value = next ? [...plans.value, ...result.content] : result.content
    page.value = next
    hasMore.value = next + 1 < result.totalPages
  } catch (failure) {
    error.value = failure instanceof Error ? failure.message : '여행 플랜을 불러오지 못했어요.'
  } finally {
    loading.value = false
  }
}

async function create(input: PlanInput) {
  await createPlan(input)
  creating.value = false
  await load()
}

async function remove(plan: TripPlan) {
  if (deleting.value !== undefined || !window.confirm(`‘${plan.title}’ 플랜과 대화 기록을 삭제할까요?`)) return
  deleting.value = plan.id
  error.value = ''
  try {
    await deletePlan(plan.id)
    plans.value = plans.value.filter(({ id }) => id !== plan.id)
    await load()
  } catch (failure) {
    error.value = failure instanceof Error ? failure.message : '플랜을 삭제하지 못했어요.'
  } finally {
    deleting.value = undefined
  }
}
</script>

<template>
  <section class="trips-section" aria-labelledby="trips-title">
    <header class="plans-heading">
      <h2 id="trips-title">나의 여행</h2>
      <button v-if="!creating" class="primary-action" type="button" @click="creating = true">
        <span aria-hidden="true">+</span> 새 여행 만들기
      </button>
    </header>

    <div v-if="creating" class="create-card">
      <h3>새 여행</h3>
      <PlanForm submit-label="플랜 만들기" :save="create" @cancel="creating = false" />
    </div>

    <p v-if="error" class="plan-error" role="alert">{{ error }}</p>
    <p v-if="loading && !plans.length" class="empty-state" role="status">여행을 불러오는 중이에요.</p>
    <div v-else-if="!plans.length && !error && !creating" class="empty-state">
      <h3>아직 저장한 여행이 없어요</h3>
      <p>여행을 만들고 지도에서 가고 싶은 장소를 추가해 보세요.</p>
    </div>

    <ul v-if="plans.length" class="trip-list">
      <li v-for="plan in plans" :key="plan.id">
        <RouterLink class="trip-card" :to="{ name: 'trip', params: { tripId: plan.id } }">
          <span class="trip-status">{{ plan.startDate ? '날짜 지정' : '날짜 미지정' }}</span>
          <h3>{{ plan.title }}</h3>
          <p v-if="plan.startDate">{{ tripDates(plan) }}</p>
        </RouterLink>
        <button class="delete-trip" type="button" :disabled="deleting !== undefined || loading"
          :aria-label="`${plan.title} 삭제`" @click="remove(plan)">삭제</button>
      </li>
    </ul>
    <button v-if="hasMore" class="quiet-action" type="button" :disabled="loading || deleting !== undefined" @click="load(page + 1)">더 보기</button>
    <button v-else-if="error && !plans.length" class="quiet-action" type="button" @click="load()">다시 불러오기</button>
  </section>
</template>

<style scoped>
.trips-section { margin-top: 2rem; }
.plans-heading { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem; }
h2, h3, p { margin: 0; }
h2 { font-size: 1.25rem; }
.plans-heading button, .quiet-action { min-height: 2.75rem; padding-inline: 0.875rem; border: 1px solid var(--border); border-radius: var(--radius-control); }
.plans-heading button span { margin-right: 0.15rem; font-size: 1.15rem; }
.create-card, .empty-state { margin-top: 1rem; padding: clamp(1rem, 4vw, 1.75rem); border: 1px solid var(--border); border-radius: var(--radius-panel); background: var(--surface); }
.create-card { display: grid; gap: 1rem; width: min(100%, 34rem); }
.empty-state { padding-block: 3rem; color: var(--text-muted); text-align: center; }
.empty-state h3 { margin-bottom: 0.375rem; color: var(--text); font-size: 1.125rem; }
.trip-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr)); gap: 1rem; margin: 1rem 0 0; padding: 0; list-style: none; }
.trip-list li { position: relative; min-width: 0; }
.trip-card { display: block; height: 100%; padding: 1.25rem; border: 1px solid var(--border); border-radius: var(--radius-card); background: var(--surface); color: inherit; text-decoration: none; }
.trip-card:focus-visible, .trip-card:hover { border-color: var(--accent); }
.trip-card h3 { margin: 0.75rem 0 0.375rem; font-size: 1.125rem; overflow-wrap: anywhere; }
.trip-card p { color: var(--text-muted); font-variant-numeric: tabular-nums; }
.trip-status { display: inline-block; padding: 0.25rem 0.5rem; border-radius: 0.375rem; background: var(--surface-hover); color: var(--text-muted); font-size: var(--text-small); font-weight: 650; }
.delete-trip { position: absolute; top: 0.75rem; right: 0.75rem; min-height: 2.5rem; padding-inline: 0.55rem; border: 0; border-radius: var(--radius-control); background: transparent; color: var(--text-muted); font-size: var(--text-small); }
.delete-trip:enabled:hover { background: var(--danger-subtle); color: var(--danger-text); }
.quiet-action { display: block; margin: 1rem auto 0; color: var(--text); background: var(--surface); }
.plan-error { margin-top: 1rem; color: var(--danger-text); }
</style>
