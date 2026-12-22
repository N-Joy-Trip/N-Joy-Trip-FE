<script setup lang="ts">
import type { ChatRecommendation } from '../chat/chatApi'
import { toPlace } from '../places/attractions'
import type { Place } from '../places/place'

defineProps<{ recommendations: ChatRecommendation[] }>()
const emit = defineEmits<{ 'open-attraction': [place: Place] }>()
</script>

<template>
  <ul class="recommendations" aria-label="추천 관광지">
    <li v-for="place in recommendations" :key="place.attractionId" class="destination">
      <button type="button" class="destination-link" :aria-label="`${place.name} 상세 보기`"
        @click="emit('open-attraction', toPlace(place))">
        <img v-if="place.imageUrl" :src="place.imageUrl" alt="" class="destination-image"
          loading="lazy" decoding="async" />
        <span class="destination-name">{{ place.name }}</span>
        <span aria-hidden="true" class="destination-arrow">›</span>
      </button>
      <div v-if="place.evidence" class="evidence">
        <strong>추천 근거</strong>
        <p>{{ place.evidence }}</p>
      </div>
    </li>
  </ul>
</template>

<style scoped>
.recommendations { display: grid; gap: 0.5rem; margin: 0; padding: 0; list-style: none; }
.destination { border: 1px solid var(--border); border-radius: var(--radius-control); overflow: hidden; }
.destination-link {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  width: 100%;
  padding: 0.5rem 0.625rem;
  background: var(--surface);
  color: inherit;
  border: 0;
  font: inherit;
  text-align: start;
  cursor: pointer;
}
.destination-link:hover, .destination-link:focus-visible { background: var(--surface-hover); }
.destination-link:focus-visible { outline-offset: -2px; }
.destination-image { width: 3.5rem; height: 2.625rem; flex: none; border-radius: 0.375rem; object-fit: cover; }
.destination-name { flex: 1; min-width: 0; font-weight: 650; overflow-wrap: anywhere; }
.destination-arrow { color: var(--text-muted); }
.evidence { padding: 0.5rem 0.625rem; border-top: 1px solid var(--border); font-size: var(--text-small); }
.evidence p { margin: 0.25rem 0 0; color: var(--text-muted); overflow-wrap: anywhere; }
</style>
