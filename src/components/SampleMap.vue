<script setup lang="ts">
import sampleMap from '../assets/sample-map.webp'

defineProps<{
  selectedPlace?: string
  detailsPanelId?: string
}>()
const emit = defineEmits<{ 'select-place': [placeName: string] }>()

const samplePlace = '아침고요수목원'
</script>

<template>
  <section class="map" aria-label="샘플 지도">
    <div class="map-art">
      <img :src="sampleMap" alt="" />
      <button
        type="button"
        class="map-pin"
        :aria-expanded="selectedPlace === samplePlace"
        :aria-controls="detailsPanelId"
        @click="emit('select-place', samplePlace)"
      >
        <span class="pin-dot" aria-hidden="true"></span>
        {{ samplePlace }}
      </button>
    </div>
    <p class="map-caption">샘플 지도 · 경기 가평</p>
  </section>
</template>

<style scoped>
.map { position: absolute; inset: 0; overflow: hidden; }

.map-art {
  position: absolute;
  top: 50%;
  left: 50%;
  width: max(100vw, 160dvh);
  height: max(100dvh, 62.5vw);
  transform: translate(-50%, -50%);
}

.map-art img { display: block; width: 100%; height: 100%; }

.map-pin {
  position: absolute;
  top: 43%;
  left: 52%;
  display: flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.5rem 0.75rem;
  transform: translate(-50%, -50%);
  border: 1px solid #d8e3ed;
  border-radius: 2rem;
  background: var(--surface);
  color: #213854;
  box-shadow: 0 3px 10px #274b6733;
  font-size: 0.875rem;
  font-weight: 700;
  white-space: nowrap;
}

.map-pin:hover, .map-pin[aria-expanded='true'] { border-color: var(--accent); }

.pin-dot {
  width: 0.7rem;
  height: 0.7rem;
  border: 2px solid var(--accent);
  border-radius: 50%;
  background: #eaf2ff;
}

.map-caption {
  position: absolute;
  bottom: var(--space-edge);
  left: calc(var(--left-overlay-width) + var(--space-edge));
  margin: 0;
  padding: 0.35rem 0.6rem;
  border-radius: 0.375rem;
  background: #fffffff2;
  color: #445666;
  font-size: 0.75rem;
}
</style>
