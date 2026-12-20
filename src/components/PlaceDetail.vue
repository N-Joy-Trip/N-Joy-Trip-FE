<script setup lang="ts">
import { computed } from 'vue'
import type { Place } from '../places/demoPlaces'
import PlacePhoto from './PlacePhoto.vue'

const props = defineProps<{ place: Place; inPlan: boolean; canAddToPlan?: boolean; addPending?: boolean }>()
const emit = defineEmits<{ 'add-to-plan': [place: Place] }>()
const actionLabel = computed(() => {
  if (props.inPlan) return '일정에 추가됨'
  return props.addPending ? '일정에 추가하는 중' : '일정에 추가'
})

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
    <PlacePhoto class="hero-photo" :index="place.photoIndex" :url="place.imageUrl" :label="`${place.name} 이미지`" />
    <button
      v-if="canAddToPlan || inPlan"
      class="add-badge"
      type="button"
      :disabled="inPlan || addPending"
      :aria-label="actionLabel"
      :title="actionLabel"
      @click="emit('add-to-plan', place)"
    >
      <span class="calendar-icon" aria-hidden="true"></span>
      <span class="add-indicator" aria-hidden="true">{{ inPlan ? '✓' : '+' }}</span>
    </button>
    <span class="sr-only" role="status">{{ inPlan ? '이 장소가 일정에 포함되어 있습니다.' : '' }}</span>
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
    <section v-if="place.articles?.length" class="articles" aria-label="관련 기사">
      <h3>관련 기사</h3>
      <ul>
        <li v-for="article in place.articles" :key="article.url">
          <a class="article-link" :href="article.url" target="_blank" rel="noopener noreferrer">
            <img v-if="article.imageUrl" class="article-image" :src="article.imageUrl" alt="" loading="lazy" />
            <span v-else class="article-image article-placeholder" aria-hidden="true">NEWS</span>
            <span class="article-title">{{ article.title }}</span>
            <span class="article-arrow" aria-hidden="true">↗</span>
          </a>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.place-detail {
  padding: var(--space-panel);
}

.hero-photo { --place-photo-height: 11rem; }

.add-badge {
  --badge-background: var(--accent-subtle);
  position: relative;
  display: grid;
  width: 2.5rem;
  height: 2.375rem;
  place-items: center;
  margin-top: 0.625rem;
  margin-inline-start: auto;
  padding: 0;
  border: 1px solid transparent;
  border-radius: var(--radius-control);
  background: var(--badge-background);
  color: var(--accent-text);
}

.add-badge:enabled:hover { border-color: var(--accent); }
.add-badge:disabled { --badge-background: var(--success-subtle); color: var(--success-text); }

.calendar-icon {
  position: relative;
  width: 1.125rem;
  height: 1rem;
  transform: translate(-0.125rem, 0.125rem);
  border: 1.5px solid currentColor;
  border-radius: 0.2rem;
}

.calendar-icon::before {
  position: absolute;
  top: 0.2rem;
  inset-inline: 0;
  border-top: 1.5px solid currentColor;
  content: '';
}

.calendar-icon::after {
  position: absolute;
  top: -0.2rem;
  left: 0.15rem;
  width: 1.5px;
  height: 0.25rem;
  background: currentColor;
  box-shadow: 0.45rem 0 currentColor;
  content: '';
}

.add-indicator {
  position: absolute;
  top: 0.25rem;
  right: 0.25rem;
  display: grid;
  width: 0.875rem;
  height: 0.875rem;
  place-items: center;
  border-radius: 50%;
  background: var(--badge-background);
  font-size: 1rem;
  font-weight: 700;
  line-height: 1;
}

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
  font-size: var(--text-small);
  line-height: 1.5;
}

.fact + .fact { border-top: 1px solid var(--border); }
.fact dt { color: var(--text-muted); font-weight: 650; }
.fact dd { margin: 0; overflow-wrap: anywhere; }
.fact a { color: var(--accent-text); text-underline-offset: 0.18em; }
.unknown { color: var(--text-muted); }
.articles h3 { margin: 0 0 0.625rem; font-size: 0.95rem; }
.articles ul { display: grid; gap: 0.5rem; margin: 0; padding: 0; list-style: none; }
.article-link {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-height: 4.5rem;
  padding: 0.5rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  color: inherit;
  text-decoration: none;
}
.article-link:hover, .article-link:focus-visible { border-color: var(--accent); background: var(--surface-hover); }
.article-image { flex: none; width: 3.5rem; height: 3.5rem; border-radius: 0.375rem; object-fit: cover; }
.article-placeholder {
  display: grid;
  place-items: center;
  background: var(--surface-hover);
  color: var(--text-muted);
  font-size: 0.625rem;
  font-weight: 700;
  letter-spacing: 0.04em;
}
.article-title { display: -webkit-box; min-width: 0; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-height: 1.4; font-size: var(--text-small); font-weight: 650; word-break: keep-all; }
.article-arrow { flex: none; margin-left: auto; align-self: flex-start; color: var(--text-muted); }
.fact a { font-variant-numeric: tabular-nums; }

@media (max-width: 36rem) {
  .fact { grid-template-columns: minmax(0, 1fr); gap: 0.125rem; }
}
</style>
