<script setup lang="ts">
import { ref, useTemplateRef, watch } from 'vue'
import { placeCategories, type Place, type PlaceCategory } from '../places/demoPlaces'
import PlacePhoto from './PlacePhoto.vue'

const props = defineProps<{ places: readonly Place[]; selectedPlaceId?: string; detailsPanelId: string; loading?: boolean; error?: boolean; hasMore?: boolean }>()
const emit = defineEmits<{ 'select-place': [place: Place]; 'load-more': [] }>()
const query = defineModel<string>('query', { required: true })
const category = defineModel<PlaceCategory>('category')
const searchInput = useTemplateRef('searchInput')
const resultsList = useTemplateRef('resultsList')
const controlsCollapsed = ref(false)
let lastScrollTop = 0
let directionStart = 0
let scrollDirection = 0

watch(() => props.places.length, () => {
  controlsCollapsed.value = false
  lastScrollTop = resultsList.value?.scrollTop ?? 0
  directionStart = lastScrollTop
  scrollDirection = 0
}, { flush: 'post' })

function updateControlsOnScroll() {
  const list = resultsList.value
  if (!list) return

  const previousTop = lastScrollTop
  const top = Math.max(0, list.scrollTop)
  if (props.hasMore && !props.loading && list.scrollHeight - top - list.clientHeight < 180) {
    emit('load-more')
  }
  lastScrollTop = top

  if (top === 0) {
    controlsCollapsed.value = false
    directionStart = 0
    scrollDirection = 0
    return
  }

  // Collapsing the controls can clamp the scroll offset at the end of the list.
  if (previousTop > list.scrollHeight - list.clientHeight + 1) return

  const direction = Math.sign(top - previousTop)
  if (direction === 0) return
  if (direction !== scrollDirection) {
    scrollDirection = direction
    directionStart = previousTop
  }

  if (Math.abs(top - directionStart) >= 12) controlsCollapsed.value = direction > 0
}

function clearSearch() {
  query.value = ''
  searchInput.value?.focus()
}
</script>

<template>
  <section class="place-search" aria-label="장소 검색과 결과">
    <div class="search-controls" :class="{ 'is-collapsed': controlsCollapsed }" :inert="controlsCollapsed">
      <div class="search-controls-content">
        <form class="search-field" role="search" @submit.prevent>
          <span class="search-icon" aria-hidden="true"></span>
          <label for="place-query" class="sr-only">장소 검색</label>
          <input id="place-query" ref="searchInput" v-model="query" type="search" placeholder="장소 이름으로 검색" />
          <button v-if="query" type="button" class="close-button" aria-label="검색어 지우기" @click="clearSearch">
            <span aria-hidden="true">×</span>
          </button>
        </form>

        <div class="categories" role="group" aria-label="장소 유형">
          <button
            v-for="option in placeCategories"
            :key="option"
            class="category"
            type="button"
            :aria-pressed="category === option"
            @click="category = category === option ? undefined : option"
          >
            {{ option }}
          </button>
        </div>
        <p class="result-count" role="status">{{ places.length }}곳 불러옴</p>
      </div>
    </div>

    <p v-if="loading && !places.length" class="empty" role="status">장소를 불러오는 중이에요.</p>
    <p v-else-if="error && !places.length" class="empty" role="alert">장소를 불러오지 못했어요. <button type="button" @click="emit('load-more')">다시 시도</button></p>
    <ul v-else-if="places.length" ref="resultsList" class="results" @scroll.passive="updateControlsOnScroll">
      <li v-for="place in places" :key="place.id">
        <button
          class="place-result"
          type="button"
          :aria-expanded="selectedPlaceId === place.id"
          :aria-controls="detailsPanelId"
          @click="emit('select-place', place)"
        >
          <span class="result-heading">
            <strong>{{ place.name }}</strong>
            <span>{{ place.category }}</span>
          </span>
          <span v-if="place.description" class="description">{{ place.description }}</span>
          <span class="area">{{ place.area }}</span>
          <PlacePhoto class="result-photo" :index="place.photoIndex" :url="place.imageUrl" />
        </button>
      </li>
    </ul>
    <p v-if="loading && places.length" class="empty" role="status">다음 장소를 불러오는 중이에요.</p>
    <p v-if="error && places.length" class="empty" role="alert">다음 장소를 불러오지 못했어요. <button type="button" @click="emit('load-more')">다시 시도</button></p>
    <p v-if="!loading && !error && !places.length" class="empty">조건에 맞는 장소를 찾지 못했어요.</p>
    <button v-if="hasMore && places.length && !loading && !error" type="button" class="load-more" @click="emit('load-more')">장소 더 보기</button>
  </section>
</template>

<style scoped>
.place-search {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}

.search-controls {
  display: grid;
  flex: none;
  grid-template-rows: minmax(0, 1fr);
  overflow: hidden;
  transition: grid-template-rows var(--motion-fast) var(--motion-standard);
}

.search-controls.is-collapsed { grid-template-rows: minmax(0, 0fr); }

.search-controls-content {
  align-self: end;
  min-height: 0;
  padding: var(--space-panel) var(--space-panel) 0.625rem;
  border-bottom: 1px solid var(--border);
  background: var(--surface);
}

@media (prefers-reduced-motion: reduce) {
  .search-controls { transition: none; }
}

.search-field {
  display: flex;
  min-height: 2.875rem;
  align-items: center;
  gap: 0.65rem;
  padding-inline: 0.75rem 0.375rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  background: var(--surface-field);
  color: var(--text-muted);
}

.search-field:focus-within {
  border-color: var(--accent);
  box-shadow: 0 0 0 1px var(--accent);
}

.search-icon {
  position: relative;
  flex: 0 0 0.825rem;
  height: 0.825rem;
  margin-right: 0.15rem;
  border: 1.5px solid currentColor;
  border-radius: 50%;
}

.search-icon::after {
  position: absolute;
  right: -0.27rem;
  bottom: -0.125rem;
  width: 0.4rem;
  height: 1.5px;
  transform: rotate(45deg);
  background: currentColor;
  content: '';
}

.search-field input {
  flex: 1;
  min-width: 0;
  min-height: 2.5rem;
  padding: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--text);
}

.search-field input::-webkit-search-cancel-button { display: none; }

.categories { display: flex; flex-wrap: wrap; gap: 0.375rem; margin-top: 0.75rem; }

.category {
  min-height: 2rem;
  padding: 0.2rem 0.625rem;
  border: 1px solid var(--border);
  border-radius: 2rem;
  background: var(--surface);
  color: var(--text-muted);
  font-size: var(--text-small);
  white-space: nowrap;
}

.category:hover { border-color: var(--border-strong); }
.category[aria-pressed='true'] { border-color: var(--border-strong); background: var(--accent-subtle); color: var(--accent-text); font-weight: 700; }
.result-count { margin: 0.75rem 0 0; color: var(--text-muted); font-size: var(--text-small); font-variant-numeric: tabular-nums; }

.results {
  min-height: 0;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  overflow-anchor: none;
  overscroll-behavior-y: contain;
  list-style: none;
}
.results li + li { border-top: 1px solid var(--border); }

.place-result {
  position: relative;
  display: grid;
  width: 100%;
  gap: 0.375rem;
  padding: var(--space-panel);
  border: 0;
  background: var(--surface);
  color: inherit;
  text-align: start;
}

.place-result:hover { background: var(--surface-hover); }
.place-result[aria-expanded='true'] {
  background: var(--place-selection-fill);
  box-shadow: inset 3px 0 var(--place-selection-edge);
}
.place-result:focus-visible { outline-offset: -3px; }

.result-heading { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.25rem 0.5rem; padding-inline-end: 1em; }
.result-heading strong { overflow-wrap: anywhere; }
.place-result::after {
  position: absolute;
  inset-block-start: calc(var(--space-panel) + 0.35em);
  inset-inline-end: var(--space-panel);
  width: 0.45em;
  height: 0.45em;
  border-block-start: 2px solid var(--text-muted);
  border-inline-end: 2px solid var(--text-muted);
  transform: rotate(45deg);
  content: '';
}
.result-heading > span, .area { color: var(--text-muted); font-size: var(--text-small); }
.description { font-size: 0.9375rem; line-height: 1.5; }

.result-photo { margin-top: 0.375rem; }
.empty { margin: 0; padding: 1.25rem 0.875rem; color: var(--text-muted); line-height: 1.55; }
.load-more { flex: none; min-height: 2.5rem; margin: .75rem; border: 1px solid var(--border-strong); border-radius: var(--radius-control); background: var(--surface); color: var(--accent-text); font-weight: 700; }
.load-more:hover { background: var(--surface-hover); }
</style>
