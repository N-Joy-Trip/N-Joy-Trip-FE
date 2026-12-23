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
      <img v-if="place.imageUrl" :src="place.imageUrl" alt="" class="destination-image"
        loading="lazy" decoding="async" />
      <div class="destination-copy">
        <div class="destination-name">{{ place.name }}</div>
        <p v-if="place.summary" class="destination-summary">{{ place.summary }}</p>
      </div>
      <button type="button" class="destination-details" aria-controls="place-detail"
        :aria-label="`${place.name} 상세 보기`" @click="emit('open-attraction', toPlace(place))">
        상세 보기
      </button>
    </li>
  </ul>
</template>

<style scoped>
.recommendations {
  margin: 0;
  padding: 0;
  list-style: none;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
}
.destination {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem;
}
.destination + .destination { border-top: 1px solid var(--border); }
.destination-image { width: 2.75rem; height: 2.75rem; flex: none; border-radius: 0.375rem; object-fit: cover; }
.destination-copy { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.destination-name { font-weight: 650; }
.destination-summary {
  display: -webkit-box;
  margin: 0.125rem 0 0;
  overflow: hidden;
  color: var(--text-muted);
  font-size: var(--text-small);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.destination-details {
  flex: none;
  min-height: 2rem;
  padding-inline: 0.625rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  background: var(--surface);
  color: var(--accent-text);
  font: inherit;
  font-size: var(--text-small);
  font-weight: 650;
  white-space: nowrap;
  cursor: pointer;
}
.destination-details:hover { background: var(--surface-hover); }
</style>
