<script setup lang="ts">
import { onActivated, onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import sampleMap from '../assets/sample-map.webp'
import type { MapBounds, Place } from '../places/demoPlaces'

const props = defineProps<{
  places: readonly Place[]
  selectedPlace?: Place
  detailsPanelId?: string
  compactMarkers?: boolean
}>()
const emit = defineEmits<{
  'select-place': [place: Place]
  'bounds-change': [bounds: MapBounds]
}>()

const art = useTemplateRef('art')
const viewport = useTemplateRef('viewport')
let observer: ResizeObserver | undefined

function reportBounds() {
  const map = art.value?.getBoundingClientRect()
  const visible = viewport.value?.getBoundingClientRect()
  if (!map?.width || !map.height || !visible?.width || !visible.height) return

  emit('bounds-change', {
    left: (visible.left - map.left) / map.width,
    right: (visible.right - map.left) / map.width,
    top: (visible.top - map.top) / map.height,
    bottom: (visible.bottom - map.top) / map.height,
  })
}

onMounted(() => {
  if (!art.value || !viewport.value) return
  observer = new ResizeObserver(reportBounds)
  observer.observe(art.value)
  observer.observe(viewport.value)
  reportBounds()
})
onActivated(reportBounds)
watch(() => [props.selectedPlace?.id, props.compactMarkers], reportBounds, { flush: 'post' })
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <section class="map" aria-label="샘플 지도">
    <div ref="viewport" class="map-viewport" aria-hidden="true"></div>
    <div
      ref="art"
      class="map-art"
      :class="{ 'map-art--focused': compactMarkers && selectedPlace }"
      :style="selectedPlace ? { '--place-x': selectedPlace.x } : undefined"
    >
      <img :src="sampleMap" alt="" />
      <button
        v-for="place in places"
        :key="place.id"
        type="button"
        class="map-pin"
        :class="{ 'map-pin--compact': compactMarkers }"
        :style="{ left: `${place.x * 100}%`, top: `${place.y * 100}%` }"
        :aria-label="place.name"
        :aria-expanded="selectedPlace?.id === place.id"
        :aria-controls="detailsPanelId"
        @click="emit('select-place', place)"
      >
        <span class="pin-dot" aria-hidden="true"></span>
        <span class="pin-label">{{ place.name }}</span>
      </button>
    </div>
    <p class="map-caption">샘플 지도 · 경기 가평</p>
  </section>
</template>

<style scoped>
.map { position: absolute; inset: 0; overflow: hidden; }
.map-viewport { position: absolute; inset: 0 0 0 var(--left-overlay-width); pointer-events: none; }

.map-art {
  --map-art-width: max(100vw, 160dvh);
  position: absolute;
  top: 50%;
  left: 50%;
  width: var(--map-art-width);
  height: max(100dvh, 62.5vw);
  transform: translate(-50%, -50%);
}

.map-art--focused {
  left: clamp(
    calc(100% - var(--map-art-width)),
    calc((100% + var(--left-overlay-width)) / 2 - var(--map-art-width) * var(--place-x)),
    var(--left-overlay-width)
  );
  transform: translateY(-50%);
}

.map-art img { display: block; width: 100%; height: 100%; }

.map-pin {
  position: absolute;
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

.map-pin--compact {
  display: grid;
  width: 1.75rem;
  height: 1.75rem;
  place-items: center;
  padding: 0;
}

.map-pin--compact:hover, .map-pin--compact:focus-visible, .map-pin--compact[aria-expanded='true'] { z-index: 1; }

.map-pin--compact .pin-label {
  position: absolute;
  bottom: calc(100% + 0.375rem);
  left: 50%;
  visibility: hidden;
  padding: 0.375rem 0.5rem;
  transform: translateX(-50%);
  border-radius: 0.375rem;
  background: var(--surface);
  box-shadow: 0 3px 10px #274b6733;
  pointer-events: none;
}

.map-pin--compact:is(:hover, :focus-visible, [aria-expanded='true']) .pin-label { visibility: visible; }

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
