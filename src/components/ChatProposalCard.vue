<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId } from 'vue'
import { ApiError } from '../api/client'
import { approveProposal, loadProposal, type ProposalVisit } from '../chat/proposals'

const props = defineProps<{
  planId: number
  proposalId: number
  refreshItinerary: (planId: number) => void
}>()
const previewId = useId()
const controller = new AbortController()
const expanded = ref(false)
const loading = ref(false)
const approving = ref(false)
const conflict = ref(false)
const error = ref('')
const preview = ref<Awaited<ReturnType<typeof loadProposal>>>()
const sections = computed(() => preview.value ? [
  { label: '변경 전', visits: preview.value.before },
  { label: '변경 후', visits: preview.value.after },
] : [])

onBeforeUnmount(() => controller.abort())

async function togglePreview() {
  expanded.value = !expanded.value
  if (!expanded.value || preview.value || loading.value) return

  loading.value = true
  error.value = ''
  try {
    preview.value = await loadProposal(props.planId, props.proposalId, controller.signal)
  } catch {
    if (!controller.signal.aborted) error.value = '일정을 불러오지 못했어요. 다시 열어 주세요.'
  } finally {
    loading.value = false
  }
}

async function approve() {
  if (preview.value?.status !== 'PENDING_APPROVAL' || approving.value || conflict.value) return

  approving.value = true
  error.value = ''
  try {
    const approval = await approveProposal(props.planId, props.proposalId)
    props.refreshItinerary(props.planId)
    if (controller.signal.aborted) return
    preview.value.status = 'APPLIED'
    preview.value.operatingInfoWarning = approval.operatingInfoWarning
  } catch (cause) {
    if (controller.signal.aborted) return
    if (cause instanceof ApiError && cause.status === 409) {
      conflict.value = true
      error.value = cause.message
    } else {
      error.value = '일정을 반영하지 못했어요. 다시 시도해 주세요.'
    }
  } finally {
    approving.value = false
  }
}

function visitSchedule(visit: ProposalVisit) {
  const start = visit.startTime?.slice(0, 5)
  const end = visit.endTime?.slice(0, 5)
  const time = [start, end].filter(Boolean).join('–')
  return [visit.visitDate ?? '날짜 미정', time].filter(Boolean).join(' ')
}
</script>

<template>
  <div class="proposal">
    <button class="preview-toggle" type="button" :aria-expanded="expanded" :aria-controls="previewId"
      @click="togglePreview">
      {{ expanded ? '미리보기 닫기' : '일정 미리보기' }}
    </button>
    <span v-if="preview?.status === 'APPLIED'" class="proposal-status" role="status">일정에 반영됨</span>

    <p v-if="preview?.operatingInfoWarning" class="operating-info-warning" role="status">
      {{ preview.operatingInfoWarning }}
    </p>

    <div v-show="expanded" :id="previewId" class="preview">
      <p v-if="loading" class="proposal-status" role="status">일정을 불러오는 중이에요.</p>
      <div v-if="preview" class="comparison">
        <section v-for="section in sections" :key="section.label" class="itinerary">
          <h3>{{ section.label }}</h3>
          <p v-if="!section.visits.length" class="proposal-status">등록된 장소가 없어요.</p>
          <ol v-else>
            <li v-for="(visit, index) in section.visits" :key="index">
              <strong>{{ visit.name }}</strong>
              <span class="proposal-status">{{ visitSchedule(visit) }}</span>
              <span v-if="visit.memo" class="proposal-status">{{ visit.memo }}</span>
              <span v-if="visit.reason" class="proposal-status">{{ visit.reason }}</span>
            </li>
          </ol>
        </section>
      </div>
      <p v-if="error" class="proposal-status" role="alert">{{ error }}</p>
      <button v-if="preview?.status === 'PENDING_APPROVAL'" class="primary-action approve" type="button"
        :disabled="approving || conflict" @click="approve">
        {{ approving ? '반영 중…' : '일정 승인' }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.proposal {
  padding: 0.625rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  background: var(--surface);
}

.preview-toggle, .approve {
  padding: 0.4rem 0.65rem;
  border-radius: var(--radius-control);
  font: inherit;
  font-size: var(--text-small);
  font-weight: 650;
}

.preview-toggle {
  border: 1px solid var(--border);
  background: var(--surface-hover);
  color: inherit;
  cursor: pointer;
}

.proposal > .proposal-status { margin-inline-start: 0.5rem; }
.preview { display: grid; justify-items: start; gap: 0.5rem; padding-top: 0.5rem; }

.comparison {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr));
  width: 100%;
  gap: 0.5rem;
}

.itinerary { min-width: 0; padding: 0.5rem; border-radius: var(--radius-control); background: var(--surface-hover); }
.itinerary h3 { margin: 0 0 0.25rem; font-size: var(--text-small); }
.itinerary ol { margin: 0; padding-inline-start: 1.25rem; font-size: var(--text-small); }
.itinerary li { padding-block: 0.25rem; overflow-wrap: anywhere; }
.itinerary li span { display: block; }
.proposal-status { margin: 0; color: var(--text-muted); font-size: var(--text-small); overflow-wrap: anywhere; }
.operating-info-warning { margin: 0.5rem 0 0; font-size: var(--text-small); }
.approve { border: 0; }
</style>
