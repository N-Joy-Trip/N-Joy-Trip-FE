<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { createPlan, listPlans, type PlanInput, type TripPlan } from '../trips/plans'
import PlanForm from './PlanForm.vue'

const emit = defineEmits<{ select: [] }>()
const trips = ref<TripPlan[]>([])
const page = ref(0)
const totalPages = ref(0)
const loading = ref(false)
const creating = defineModel<boolean>('creating', { required: true })
const error = ref('')
let listing: Promise<void> | undefined

function load(next = 0) {
  if (listing) return listing
  loading.value = true
  error.value = ''
  listing = listPlans(next)
    .then((result) => {
      trips.value = next === 0 ? result.content : [...trips.value, ...result.content]
      page.value = next
      totalPages.value = result.totalPages
    })
    .catch((failure) => {
      error.value = failure instanceof Error ? failure.message : '여행 목록을 불러오지 못했어요.'
    })
    .finally(() => {
      loading.value = false
      listing = undefined
    })
  return listing
}

onMounted(() => { void load() })

async function create(input: PlanInput) {
  await createPlan(input)
  creating.value = false
  await listing
  await load(0)
}

function select(event: MouseEvent) {
  if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    emit('select')
  }
}
</script>

<template>
  <section class="trip-picker" aria-label="저장한 여행">
    <div v-if="creating" class="create-form">
      <PlanForm submit-label="플랜 만들기" :save="create" @cancel="creating = false" />
    </div>
    <ul v-if="trips.length">
      <li v-for="trip in trips" :key="trip.id">
        <RouterLink :to="{ name: 'trip', params: { tripId: trip.id } }" @click="select">
          <span class="trip-name">{{ trip.title }}</span>
          <span class="trip-date">{{ trip.startDate ? `${trip.startDate} ~ ${trip.endDate}` : '날짜 미지정' }}</span>
        </RouterLink>
      </li>
    </ul>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-else-if="loading && !trips.length" role="status">여행 목록을 불러오는 중이에요.</p>
    <p v-else-if="!trips.length && !creating">저장된 여행이 없어요.</p>
    <button v-if="error && !creating" class="quiet-action" type="button" @click="load()">다시 불러오기</button>
    <button v-else-if="page + 1 < totalPages && !creating" class="quiet-action" type="button" :disabled="loading" @click="load(page + 1)">더 보기</button>
  </section>
</template>

<style scoped>
.trip-picker { display: grid; flex: 1; min-height: 0; align-content: start; gap: 0.65rem; overflow: auto; padding: var(--space-panel); }
.create-form { padding: 0.75rem; border: 1px solid var(--border); border-radius: var(--radius-control); }
ul { display: grid; gap: 0.4rem; margin: 0; padding: 0.125rem; list-style: none; }
a {
  position: relative;
  display: grid;
  gap: 0.2rem;
  padding: 0.55rem 1.5rem 0.55rem 0.65rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  background: var(--surface);
  color: var(--text);
  text-decoration: none;
}
a:hover { background: var(--surface-hover); }
a[aria-current='page'] { border-color: var(--accent); background: var(--accent-subtle); }
a::after { position: absolute; right: 0.65rem; top: 50%; width: 0.42rem; height: 0.42rem; border-top: 1px solid var(--text-muted); border-right: 1px solid var(--text-muted); transform: translateY(-50%) rotate(45deg); content: ''; }
.trip-name { font-size: 0.9rem; font-weight: 650; overflow-wrap: anywhere; }
.trip-date, p { color: var(--text-muted); font-size: var(--text-small); }
p { margin: 0; }
.quiet-action { justify-self: start; min-height: 2.25rem; padding-inline: 0.65rem; border: 1px solid var(--border); border-radius: var(--radius-control); background: var(--surface); color: var(--text); font-size: var(--text-small); }
</style>
