<script setup lang="ts">
import { computed } from 'vue'
import type { Place } from '../places/demoPlaces'
import PlacePhoto from './PlacePhoto.vue'

const props = defineProps<{ place: Place; inPlan: boolean }>()
const emit = defineEmits<{ 'add-to-plan': [place: Place] }>()

const facts = computed(() => {
  const { place } = props

  return [
    { label: '주소', value: place.address ?? place.area },
    { label: '운영시간', value: place.openingHours },
    { label: '휴무일', value: place.closedDays },
    { label: '전화번호', value: place.phone, href: place.phone ? `tel:${place.phone}` : undefined },
    { label: '주차 여부', value: place.parking === undefined ? undefined : place.parking ? '가능' : '불가' },
  ]
})
</script>

<template>
  <div class="place-detail">
    <PlacePhoto class="hero-photo" :index="place.photoIndex" :label="`${place.name} 예시 이미지`" />
    <p v-if="place.description" class="description">{{ place.description }}</p>

    <dl class="place-facts">
      <div v-for="fact in facts" :key="fact.label" class="fact">
        <dt>{{ fact.label }}</dt>
        <dd>
          <a v-if="fact.href" :href="fact.href">{{ fact.value }}</a>
          <span v-else-if="fact.value">{{ fact.value }}</span>
          <span v-else class="unknown">정보 없음</span>
        </dd>
      </div>
    </dl>

    <button class="add-button" type="button" :disabled="inPlan" @click="emit('add-to-plan', place)">
      {{ inPlan ? '일정에 추가됨' : '일정에 추가' }}
    </button>
    <span class="sr-only" role="status">{{ inPlan ? '이 장소가 일정에 포함되어 있습니다.' : '' }}</span>
  </div>
</template>

<style scoped>
.place-detail {
  padding: 0.875rem;
}

.hero-photo { --place-photo-height: 11rem; }

.description {
  margin: 0.875rem 0 0;
  line-height: 1.55;
  overflow-wrap: anywhere;
  word-break: keep-all;
}

.place-facts {
  margin: 1rem 0;
  border-block: 1px solid var(--border);
}

.fact {
  display: grid;
  grid-template-columns: 4.75rem minmax(0, 1fr);
  gap: 0.5rem;
  padding: 0.625rem 0;
  font-size: 0.875rem;
  line-height: 1.5;
}

.fact + .fact { border-top: 1px solid var(--border); }
.fact dt { color: #40546c; font-weight: 650; }
.fact dd { margin: 0; overflow-wrap: anywhere; }
.fact a { color: #194cac; text-underline-offset: 0.18em; }
.unknown { color: #58697b; }

.add-button {
  width: 100%;
  min-height: 2.75rem;
  padding: 0.5rem 0.75rem;
  border: 1px solid transparent;
  border-radius: 0.625rem;
  background: var(--accent);
  color: var(--surface);
  font-weight: 700;
}

.add-button:enabled:hover { background: #174dbb; }
.add-button:disabled { background: #eef3fb; color: #40546c; cursor: default; }

@media (max-width: 36rem) {
  .fact { grid-template-columns: minmax(0, 1fr); gap: 0.125rem; }
}
</style>
