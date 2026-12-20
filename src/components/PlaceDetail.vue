<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, useId, useTemplateRef, watch } from 'vue'
import type { Place } from '../places/place'
import PlacePhoto from './PlacePhoto.vue'

const props = defineProps<{ place: Place; inPlan: boolean; canAddToPlan?: boolean; addPending?: boolean; loading?: boolean }>()
const emit = defineEmits<{ 'add-to-plan': [place: Place] }>()
const actionLabel = computed(() => {
  if (props.inPlan) return '일정에 추가됨'
  return props.addPending ? '일정에 추가하는 중' : '일정에 추가'
})

const descriptionId = useId()
const descriptionText = useTemplateRef('descriptionText')
const descriptionExpanded = ref(false)
const canExpandDescription = ref(false)
let descriptionObserver: ResizeObserver | undefined

function measureDescription() {
  const element = descriptionText.value
  canExpandDescription.value = Boolean(element
    && element.scrollHeight > Number.parseFloat(getComputedStyle(element).lineHeight) * 3 + 1)
}

watch(descriptionText, (element) => {
  descriptionObserver?.disconnect()
  if (element) descriptionObserver?.observe(element)
  measureDescription()
})
watch(() => props.place.description, () => {
  descriptionExpanded.value = false
  measureDescription()
}, { flush: 'post' })
onMounted(() => {
  descriptionObserver = new ResizeObserver(measureDescription)
  if (descriptionText.value) descriptionObserver.observe(descriptionText.value)
  measureDescription()
})
onBeforeUnmount(() => descriptionObserver?.disconnect())

const facts = computed(() => {
  const { place } = props

  let hoursLabel = '운영시간'
  let closedLabel = '휴무일'
  if (place.category === '숙박') hoursLabel = '입실·퇴실'
  if (place.category === '레포츠') {
    hoursLabel = '이용시간'
    closedLabel = '휴장일'
  }
  if (place.category === '축제-공연') hoursLabel = '공연 시간'

  return [
    { label: '주소', value: place.address ?? place.area },
    ...(place.operatingFacts ?? []),
    { label: hoursLabel, value: place.openingHours },
    { label: closedLabel, value: place.closedDays },
    { label: '전화번호', value: place.phone, href: place.phone ? `tel:${place.phone}` : undefined },
    { label: '주차 여부', value: place.parking === undefined ? undefined : place.parking ? '가능' : '불가' },
  ].filter(({ value }) => value?.trim())
})
</script>

<template>
  <div class="place-detail">
    <PlacePhoto v-if="place.imageUrl" class="hero-photo" :url="place.imageUrl" :label="`${place.name} 이미지`" />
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
    <section class="place-intro" aria-label="관광지 소개">
      <h3>소개</h3>
      <template v-if="place.description">
        <p :id="descriptionId" ref="descriptionText" class="description"
          :class="{ 'is-collapsed': !descriptionExpanded }">{{ place.description }}</p>
        <button v-if="canExpandDescription" type="button" class="description-toggle"
          :aria-controls="descriptionId" :aria-expanded="descriptionExpanded"
          @click="descriptionExpanded = !descriptionExpanded">{{ descriptionExpanded ? '접기' : '더보기' }}</button>
      </template>
      <p v-else-if="loading" class="intro-status" role="status">소개를 불러오는 중이에요.</p>
      <p v-else class="intro-status">등록된 소개가 없어요.</p>
    </section>

    <dl class="place-facts">
      <div v-for="fact in facts" :key="fact.label" class="fact">
        <dt>{{ fact.label }}</dt>
        <dd>
          <a v-if="fact.href" :href="fact.href">{{ fact.value }}</a>
          <span v-else>{{ fact.value }}</span>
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
      <p v-if="place.articles.some((article) => article.url.startsWith('https://korean.visitkorea.or.kr/'))"
        class="article-source">
        출처 <a href="https://korean.visitkorea.or.kr/" target="_blank" rel="noopener noreferrer">한국관광공사 대한민국 구석구석</a>
      </p>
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

.place-intro { margin-top: 0.875rem; }
.place-intro h3 { margin: 0; font-size: 0.9375rem; }
.intro-status { margin: 0.35rem 0 0; color: var(--text-muted); font-size: var(--text-small); }
.description {
  margin: 0.35rem 0 0;
  white-space: pre-line;
  line-height: 1.55;
  overflow-wrap: anywhere;
  word-break: keep-all;
}

.description.is-collapsed {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

.description-toggle {
  margin-top: 0.35rem;
  padding: 0.25rem 0;
  border: 0;
  background: transparent;
  color: var(--accent-text);
  font-size: var(--text-small);
  font-weight: 700;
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
.fact dd { margin: 0; overflow-wrap: anywhere; white-space: pre-line; }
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
.article-source { margin: 0.75rem 0 0; color: var(--text-muted); font-size: var(--text-small); }
.article-source a { color: inherit; text-underline-offset: 0.18em; }
.article-title { display: -webkit-box; min-width: 0; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-height: 1.4; font-size: var(--text-small); font-weight: 650; word-break: keep-all; }
.article-arrow { flex: none; margin-left: auto; align-self: flex-start; color: var(--text-muted); }
.fact a { font-variant-numeric: tabular-nums; }

@media (max-width: 36rem) {
  .fact { grid-template-columns: minmax(0, 1fr); gap: 0.125rem; }
}
</style>
