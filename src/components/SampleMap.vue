<script setup lang="ts">
import { computed, onActivated, onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import sampleMap from '../assets/sample-map.webp'
import type { MapBounds, Place } from '../places/demoPlaces'

const props = defineProps<{
  places: readonly Place[]
  routes?: readonly { date: string; places: readonly Place[] }[]
  highlightedDate?: string
  selectedPlace?: Place
  detailsPanelId?: string
  compactMarkers?: boolean
  focusSelected?: boolean
}>()
const emit = defineEmits<{
  'select-place': [place: Place]
  'bounds-change': [bounds: MapBounds]
}>()

const art = useTemplateRef('art')
const viewport = useTemplateRef('viewport')
let observer: ResizeObserver | undefined
const dayColors = ['var(--route-blue)', 'var(--route-rose)', 'var(--route-teal)', 'var(--route-amber)']
const routes = computed(() => (props.routes ?? []).map((route, index) => ({
  ...route,
  color: dayColors[index % dayColors.length],
  segments: route.places.slice(1).flatMap((to, index) => {
    const from = route.places[index]
    if (!from) return []

    // The sample map image has a width-to-height ratio of 8:5.
    const dx = to.x - from.x
    const dy = (to.y - from.y) * 0.625
    if (dx === 0 && dy === 0) return []

    return [{
      x: from.x,
      y: from.y,
      length: Math.hypot(dx, dy),
      angle: Math.atan2(dy, dx),
    }]
  }),
})))
const highlightedRoute = computed(() => routes.value.find((route) => route.date === props.highlightedDate))
const highlightedPlaces = computed(() => new Set(highlightedRoute.value?.places.map((place) => place.id)))
const markerColors = computed(() => new Map(routes.value.flatMap((route) =>
  route.places.map((place) => [place.id, route.color] as const),
)))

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
watch(() => [props.selectedPlace?.id, props.focusSelected], reportBounds, { flush: 'post' })
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <section class="map" aria-label="샘플 지도">
    <div ref="viewport" class="map-viewport" aria-hidden="true"></div>
    <div
      ref="art"
      class="map-art"
      :class="{ 'map-art--focused': focusSelected && selectedPlace }"
      :style="selectedPlace ? { '--place-x': selectedPlace.x } : undefined"
    >
      <img :src="sampleMap" alt="" />
      <div
        v-for="route in routes"
        :key="route.date"
        class="map-route"
        :class="{ 'is-dimmed': highlightedRoute && route !== highlightedRoute, 'is-highlighted': route === highlightedRoute }"
        :style="{ '--route-color': route.color }"
        aria-hidden="true"
      >
        <span
          v-for="(segment, index) in route.segments"
          :key="index"
          class="route-segment"
          :style="{
            left: segment.x * 100 + '%',
            top: segment.y * 100 + '%',
            width: segment.length * 100 + '%',
            transform: 'rotate(' + segment.angle + 'rad)',
          }"
        >
          <span class="route-arrow"></span>
        </span>
      </div>
      <button
        v-for="place in places"
        :key="place.id"
        type="button"
        class="map-pin"
        :class="{
          'map-pin--compact': compactMarkers,
          'is-dimmed': highlightedRoute && !highlightedPlaces.has(place.id),
          'is-highlighted': highlightedPlaces.has(place.id),
        }"
        :style="{
          left: `${place.x * 100}%`,
          top: `${place.y * 100}%`,
          '--pin-color': highlightedPlaces.has(place.id) ? highlightedRoute?.color : markerColors.get(place.id),
        }"
        :aria-label="place.name"
        :aria-expanded="selectedPlace?.id === place.id"
        :aria-controls="detailsPanelId"
        @click="emit('select-place', place)"
      >
        <span class="pin-dot" aria-hidden="true"></span>
        <span class="pin-label">{{ place.name }}</span>
      </button>
    </div>
    <p class="map-caption">위치 예시 · 실제 지도 미연동</p>
  </section>
</template>

<style scoped>
.map {
  --route-blue: #2158b7;
  --route-rose: #a03570;
  --route-teal: #077964;
  --route-amber: #92551e;
  position: absolute;
  inset: 0;
  overflow: hidden;
}

:global(:root[data-theme='dark'] .map) {
  --route-blue: #a9c5ff;
  --route-rose: #ffaed4;
  --route-teal: #92e1cf;
  --route-amber: #f5c491;
}

:global(:root[data-theme='dark'] .map-art img) { filter: brightness(0.48) saturate(0.65); }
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

.map-route {
  position: absolute;
  inset: 0;
  color: var(--route-color);
  pointer-events: none;
}

.map-route.is-highlighted { z-index: 1; }

.route-segment {
  position: absolute;
  border-top: 2px dashed currentColor;
  transform-origin: 0 0;
}

.map-route.is-highlighted .route-segment { border-top-width: 3px; }

.route-arrow {
  position: absolute;
  top: -1px;
  right: min(1.25rem, 25%);
  width: 0.5rem;
  height: 0.5rem;
  transform: translateY(-50%) rotate(45deg);
  border-top: 2px solid currentColor;
  border-right: 2px solid currentColor;
}

.is-dimmed { opacity: 0.25; }

.map-pin {
  position: absolute;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.5rem 0.75rem;
  transform: translate(-50%, -50%);
  border: 1px solid var(--border-strong);
  border-radius: 2rem;
  background: var(--surface);
  color: var(--text);
  box-shadow: 0 3px 10px #274b6733;
  font-size: var(--text-small);
  font-weight: 700;
  white-space: nowrap;
}

.map-pin:hover { border-color: var(--accent); }

.map-pin--compact {
  display: grid;
  width: 1.75rem;
  height: 1.75rem;
  place-items: center;
  padding: 0;
}

.map-pin--compact:is(:hover, :focus-visible, [aria-expanded='true'], .is-highlighted) { z-index: 3; }
.map-pin.is-highlighted { border-color: var(--pin-color, var(--accent)); }
.map-pin[aria-expanded='true'] {
  z-index: 4;
  border-color: var(--map-selection);
  box-shadow: 0 0 0 1px var(--map-selection), 0 3px 10px #274b6733;
  opacity: 1;
}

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

.map-pin--compact:is(:hover, :focus-visible, [aria-expanded='true'], .is-highlighted) .pin-label { visibility: visible; }

.pin-dot {
  width: 0.7rem;
  height: 0.7rem;
  border: 2px solid var(--pin-color, var(--accent));
  border-radius: 50%;
  background: var(--accent-subtle);
}

.map-pin[aria-expanded='true'] .pin-dot {
  border-color: var(--map-selection);
  background: var(--map-selection);
}

.map-caption {
  position: absolute;
  bottom: var(--space-edge);
  left: calc(var(--left-overlay-width) + var(--space-edge));
  margin: 0;
  padding: 0.35rem 0.6rem;
  border-radius: 0.375rem;
  background: var(--surface);
  color: var(--text-muted);
  font-size: 0.75rem;
}
</style>
