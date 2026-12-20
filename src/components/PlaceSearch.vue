<script setup lang="ts">
import { useTemplateRef, watch } from 'vue'
import { placeCategories, type Place, type PlaceCategory } from '../places/place'
import PlacePhoto from './PlacePhoto.vue'

const props = defineProps<{
  places: readonly Place[]
  selectedPlaceId?: string
  detailsPanelId: string
  loading?: boolean
  error?: boolean
  hasMore?: boolean
}>()
const emit = defineEmits<{ 'select-place': [place: Place]; 'load-more': []; search: [] }>()
const query = defineModel<string>('query', { required: true })
const category = defineModel<PlaceCategory>('category')
const searchInput = useTemplateRef('searchInput')
const resultsList = useTemplateRef('resultsList')

watch(() => props.selectedPlaceId, (id) => {
  if (!id) return
  const selected = Array.from(resultsList.value?.querySelectorAll<HTMLElement>('[data-place-id]') ?? [])
    .find((result) => result.dataset.placeId === id)
  selected?.scrollIntoView({ block: 'nearest' })
}, { flush: 'post' })

function loadMoreNearEnd() {
  const list = resultsList.value
  if (list && props.hasMore && !props.loading && !props.error
    && list.scrollHeight - list.scrollTop - list.clientHeight < 160) emit('load-more')
}

function clearSearch() {
  query.value = ''
  searchInput.value?.focus()
}
</script>

<template>
  <section class="place-search" aria-label="관광지 검색">
    <div class="search-controls">
      <form class="search-field" role="search" @submit.prevent="emit('search')">
        <button type="submit" class="search-submit" aria-label="검색">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="5.5" />
            <path d="m15 15 4.5 4.5" stroke-linecap="round" />
          </svg>
        </button>
        <label for="place-query" class="sr-only">관광지 이름</label>
        <input id="place-query" ref="searchInput" v-model="query" type="search" placeholder="관광지 이름으로 검색" />
        <button v-if="query" type="button" class="clear-query" aria-label="검색어 지우기" @click="clearSearch">×</button>
      </form>

      <div class="categories" role="group" aria-label="장소 유형">
        <button class="category" type="button" :aria-pressed="!category" @click="category = undefined">전체</button>
        <button v-for="option in placeCategories" :key="option" class="category" type="button"
          :aria-pressed="category === option" @click="category = category === option ? undefined : option">
          {{ option }}
        </button>
      </div>
      <div class="results-heading">
        <strong>{{ query.trim() ? '검색 결과' : '관광지' }}</strong>
        <span v-if="places.length">{{ places.length }}곳<span v-if="hasMore"> 이상</span></span>
      </div>
    </div>

    <ul ref="resultsList" class="results" :aria-busy="loading" @scroll.passive="loadMoreNearEnd">
      <li v-for="place in places" :key="place.id">
        <button class="place-result" type="button" :data-place-id="place.id"
          :aria-expanded="selectedPlaceId === place.id" :aria-controls="detailsPanelId" @click="emit('select-place', place)">
          <span class="result-copy">
            <span class="result-category">{{ place.category }}</span>
            <strong>{{ place.name }}</strong>
            <span class="address">{{ place.address || place.area }}</span>
          </span>
          <PlacePhoto v-if="place.imageUrl" class="result-photo" :url="place.imageUrl" />
        </button>
      </li>
      <li v-if="loading" class="result-status" role="status">관광지를 불러오는 중이에요.</li>
      <li v-else-if="error" class="result-status" role="alert">
        관광지를 불러오지 못했어요.
        <button type="button" @click="emit('load-more')">다시 시도</button>
      </li>
      <li v-else-if="!places.length" class="result-status">조건에 맞는 관광지를 찾지 못했어요.</li>
      <li v-else-if="hasMore" class="result-status">
        <button type="button" @click="emit('load-more')">관광지 더 보기</button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.place-search { display: flex; flex: 1; min-height: 0; flex-direction: column; }
.search-controls { flex: none; padding: 0.875rem 0.875rem 0.625rem; border-bottom: 1px solid var(--border); }
.search-field {
  display: flex;
  min-height: 3rem;
  align-items: center;
  padding: 0.15rem 0.375rem;
  border: 1px solid var(--border);
  border-radius: 0.875rem;
  background: var(--surface-field);
}
.search-field:focus-within { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-subtle); }
.search-field input { flex: 1; min-width: 0; border: 0; outline: none; background: transparent; color: var(--text); }
.search-field input::-webkit-search-cancel-button { display: none; }
.search-submit, .clear-query {
  display: grid;
  flex: 0 0 2.25rem;
  height: 2.25rem;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: 0.5rem;
  background: transparent;
  color: var(--accent-text);
}
.clear-query { color: var(--text-muted); font-size: 1.35rem; }
.search-submit:hover, .clear-query:hover { background: var(--accent-subtle); }
.categories {
  display: flex;
  gap: 0.4rem;
  margin: 0.8rem -0.125rem 0;
  padding: 0.125rem;
  overflow-x: auto;
  scrollbar-width: thin;
}
.category {
  flex: none;
  min-height: 2rem;
  padding: 0.2rem 0.65rem;
  border: 1px solid var(--border);
  border-radius: 2rem;
  background: var(--surface);
  color: var(--text-muted);
  font-size: var(--text-small);
  white-space: nowrap;
}
.category[aria-pressed='true'] { border-color: var(--accent); background: var(--accent-subtle); color: var(--accent-text); font-weight: 700; }
.results-heading { display: flex; align-items: baseline; justify-content: space-between; gap: 0.5rem; margin-top: 0.75rem; }
.results-heading > span { color: var(--text-muted); font-size: var(--text-small); }
.results { flex: 1; min-height: 0; margin: 0; padding: 0.35rem 0.5rem; overflow-y: auto; overscroll-behavior-y: contain; list-style: none; }
.results li + li { margin-top: 0.25rem; }
.place-result {
  display: flex;
  width: 100%;
  min-height: 5rem;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.7rem;
  border: 1px solid transparent;
  border-radius: 0.875rem;
  background: var(--surface);
  color: var(--text);
  text-align: start;
}
.place-result:hover { background: var(--surface-hover); }
.place-result[aria-expanded='true'] { border-color: var(--place-selection-edge); background: var(--place-selection-fill); }
.result-copy { display: grid; min-width: 0; gap: 0.2rem; }
.result-copy strong { line-height: 1.35; overflow-wrap: anywhere; }
.result-category { color: var(--accent-text); font-size: 0.75rem; font-weight: 700; }
.address { color: var(--text-muted); font-size: var(--text-small); overflow-wrap: anywhere; }
.result-photo { --place-photo-height: 3.5rem; width: 3.5rem; flex: 0 0 3.5rem; }
.result-status { padding: 0.8rem 0.5rem; color: var(--text-muted); font-size: var(--text-small); text-align: center; }
.result-status button { padding: 0.4rem; border: 0; border-radius: 0.5rem; background: var(--accent-subtle); color: var(--accent-text); }
@media (max-width: 34rem) { .result-photo { display: none; } }
</style>
