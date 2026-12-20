<script setup lang="ts">
import { computed, onActivated, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { loadKakaoMaps, type KakaoMap, type KakaoMaps, type MapOverlay } from '../map/kakao'
import type { MapViewport, Place } from '../places/place'

const props = defineProps<{
  places: readonly Place[]
  routes?: readonly { date: string; places: readonly Place[] }[]
  highlightedDate?: string
  selectedPlace?: Place
  detailsPanelId?: string
  searchKey: string
  regionalSearch?: boolean
  scope?: MapViewport
  focusPlace?: Place
}>()
const emit = defineEmits<{ 'select-place': [place: Place];
  'search-location': [viewport: MapViewport] }>()

const appKey = import.meta.env.VITE_KAKAO_MAP_APP_KEY?.trim()
const status = ref<'idle' | 'loading' | 'ready' | 'error'>(appKey ? 'loading' : 'idle')
const canvas = useTemplateRef('canvas')
const dayColors = ['#2860d2', '#bd4772', '#097e68', '#aa6824']
const mappedPlaces = computed(() => props.places.filter((place) => coordinates(place)))
const markers = new Map<string, {
  overlay: InstanceType<KakaoMaps['CustomOverlay']>
  button: HTMLButtonElement
  label: HTMLSpanElement
}>()
let map: KakaoMap | undefined
let maps: KakaoMaps | undefined
let routeLines: MapOverlay[] = []
let observer: ResizeObserver | undefined
let shouldFit = true
let disposed = false

function coordinates(place?: Place) {
  const location = place?.location
  if (!location || !Number.isFinite(location.latitude) || !Number.isFinite(location.longitude)
    || Math.abs(location.latitude) > 90 || Math.abs(location.longitude) > 180) return
  return location
}

function position(place?: Place) {
  const location = coordinates(place)
  if (location && maps) return new maps.LatLng(location.latitude, location.longitude)
}

function drawMarkers() {
  if (!map || !maps) return
  const visibleIds = new Set(mappedPlaces.value.map(({ id }) => id))
  const activeRoute = props.routes?.find(({ date }) => date === props.highlightedDate)
  const highlightedIds = new Set(activeRoute?.places.map(({ id }) => id))
  for (const [id, marker] of markers) {
    if (!visibleIds.has(id)) {
      marker.overlay.setMap(null)
      markers.delete(id)
    }
  }

  for (const place of mappedPlaces.value) {
    const location = position(place)
    if (!location) continue
    let marker = markers.get(place.id)
    if (!marker) {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'njoy-map-pin'
      const dot = document.createElement('span')
      dot.className = 'njoy-map-pin-dot'
      dot.setAttribute('aria-hidden', 'true')
      const label = document.createElement('span')
      label.className = 'njoy-map-pin-label'
      button.append(dot, label)
      button.addEventListener('click', () => {
        const current = props.places.find(({ id }) => id === place.id)
        if (current) emit('select-place', current)
      })
      const overlay = new maps.CustomOverlay({
        map, position: location, content: button, clickable: true, xAnchor: 0.5, yAnchor: 0.5,
      })
      marker = { overlay, button, label }
      markers.set(place.id, marker)
    } else {
      marker.overlay.setPosition(location)
    }

    const selected = props.selectedPlace?.id === place.id
    marker.label.textContent = place.name
    marker.button.setAttribute('aria-label', place.name)
    marker.button.setAttribute('aria-expanded', String(selected))
    if (props.detailsPanelId) marker.button.setAttribute('aria-controls', props.detailsPanelId)
    marker.button.classList.toggle('is-selected', selected)
    marker.button.classList.toggle('is-dimmed', Boolean(activeRoute) && !highlightedIds.has(place.id))
    marker.overlay.setZIndex(selected ? 5 : 3)
  }
}

function drawRoutes() {
  routeLines.forEach((line) => line.setMap(null))
  routeLines = []
  if (!map || !maps) return
  for (const [index, route] of (props.routes ?? []).entries()) {
    const path = route.places.flatMap((place) => {
      const location = position(place)
      return location ? [location] : []
    })
    if (path.length < 2) continue
    const highlighted = route.date === props.highlightedDate
    routeLines.push(new maps.Polyline({
      map, path, strokeColor: dayColors[index % dayColors.length] ?? '#2860d2',
      strokeWeight: highlighted ? 5 : 3,
      strokeOpacity: !props.highlightedDate || highlighted ? 0.9 : 0.25,
      strokeStyle: 'shortdash',
    }))
  }
}

function fitPlaces() {
  if (!map || !maps || !mappedPlaces.value.length) return
  const first = position(mappedPlaces.value[0])
  if (!first) return
  if (mappedPlaces.value.length === 1 || mappedPlaces.value.every((place) =>
    place.location?.latitude === first.getLat() && place.location?.longitude === first.getLng())) {
    map.setLevel(5)
    map.setCenter(first)
  } else {
    const bounds = new maps.LatLngBounds()
    mappedPlaces.value.forEach((place) => {
      const point = position(place)
      if (point) bounds.extend(point)
    })
    fitBounds(bounds)
  }
  shouldFit = false
}

function fitBounds(bounds: ReturnType<KakaoMap['getBounds']>) {
  if (!map || !canvas.value) return
  const padding = Math.round(Math.min(48, canvas.value.clientWidth * 0.12, canvas.value.clientHeight * 0.12))
  map.setBounds(bounds, padding, padding, padding, padding)
}

function zoom(change: number) {
  if (!map) return
  const level = Math.min(13, Math.max(1, map.getLevel() + change))
  map.setLevel(level)
}

function viewport(): MapViewport | undefined {
  if (!map) return
  const bounds = map.getBounds()
  const southWest = bounds.getSouthWest()
  const northEast = bounds.getNorthEast()
  const center = map.getCenter()
  return {
    north: northEast.getLat(), south: southWest.getLat(), east: northEast.getLng(), west: southWest.getLng(),
    latitude: center.getLat(), longitude: center.getLng(),
  }
}

function searchLocation() {
  const bounds = viewport()
  if (bounds) emit('search-location', bounds)
}

async function initialize() {
  if (!appKey) return
  status.value = 'loading'
  try {
    const sdk = await loadKakaoMaps(appKey)
    if (disposed || !canvas.value) return
    maps = sdk
    map = new sdk.Map(canvas.value, { center: new sdk.LatLng(36.45, 127.9), level: 12 })
    status.value = 'ready'
    drawRoutes()
    drawMarkers()
    if (!props.scope) fitPlaces()
    observer = new ResizeObserver(relayoutMap)
    observer.observe(canvas.value)
  } catch {
    if (!disposed) status.value = 'error'
  }
}

function relayoutMap() {
  if (!map) return
  const center = map.getCenter()
  map.relayout()
  map.setCenter(center)
}

watch(() => props.searchKey, () => { shouldFit = !props.scope })
watch(() => props.focusPlace, (place) => {
  const point = position(place)
  if (!map || !point) return
  shouldFit = false
  map.setLevel(5)
  map.setCenter(point)
})
watch(mappedPlaces, () => {
  drawMarkers()
  if (shouldFit && !props.selectedPlace && !props.scope) fitPlaces()
}, { flush: 'post' })
watch(() => props.selectedPlace?.id, drawMarkers, { flush: 'post' })
watch(() => [props.routes, props.highlightedDate], () => {
  drawRoutes()
  drawMarkers()
}, { flush: 'post' })
onMounted(() => { void initialize() })
onActivated(() => {
  requestAnimationFrame(() => {
    relayoutMap()
    if (shouldFit && !props.selectedPlace && !props.scope) fitPlaces()
  })
})
onBeforeUnmount(() => {
  disposed = true
  observer?.disconnect()
  markers.forEach(({ overlay }) => overlay.setMap(null))
  routeLines.forEach((line) => line.setMap(null))
})
</script>

<template>
  <section class="attraction-map" aria-label="관광지 지도">
    <div ref="canvas" class="map-canvas" :class="{ 'is-ready': status === 'ready' }"></div>

    <button v-if="status === 'ready' && regionalSearch" type="button" class="region-search" @click="searchLocation">
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M20 7v5h-5M4 17v-5h5" stroke-linecap="round" stroke-linejoin="round" />
        <path d="M6 8a7 7 0 0 1 12-1l2 5M4 12l2 5a7 7 0 0 0 12-1" stroke-linecap="round" />
      </svg>
      이 위치에서 검색
    </button>

    <div v-if="status === 'ready'" class="map-tools" role="group" aria-label="지도 조작">
      <button type="button" class="map-tool fit-tool" aria-label="표시된 관광지 한눈에 보기" title="표시된 관광지 한눈에 보기" :disabled="!mappedPlaces.length" @click="fitPlaces">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5" />
          <circle cx="12" cy="12" r="2.5" />
        </svg>
      </button>
      <div class="zoom-tools">
        <button type="button" class="map-tool" aria-label="지도 확대" title="지도 확대" @click="zoom(-1)">+</button>
        <button type="button" class="map-tool" aria-label="지도 축소" title="지도 축소" @click="zoom(1)">−</button>
      </div>
    </div>
    <div v-else class="map-notice" role="status">
      <span v-if="status === 'loading'">카카오맵을 불러오는 중이에요.</span>
      <span v-else-if="status === 'error'">카카오맵을 불러오지 못했어요.</span>
      <span v-else>카카오맵 연결이 필요해요.</span>
      <button v-if="status === 'error'" type="button" @click="initialize">다시 시도</button>
    </div>
  </section>
</template>

<style scoped>
.attraction-map { grid-area: map; position: relative; min-width: 0; min-height: 0; overflow: hidden; background: var(--canvas); }
.map-canvas {
  position: absolute;
  inset: 0;
  visibility: hidden;
}
.map-canvas.is-ready { visibility: visible; }
.map-tools, .map-notice {
  position: absolute;
  z-index: 2;
  top: var(--space-edge);
  right: var(--space-edge);
}
.region-search {
  position: absolute;
  z-index: 4;
  bottom: var(--space-edge);
  left: 50%;
  transform: translateX(-50%);
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 2.5rem;
  padding: 0.35rem 0.9rem;
  border: 1px solid var(--border);
  border-radius: 2rem;
  background: var(--surface);
  box-shadow: var(--panel-shadow);
  color: var(--accent-text);
  font-size: var(--text-small);
  font-weight: 700;
  white-space: nowrap;
}
.region-search:hover { background: var(--accent-subtle); }
.map-tools { display: flex; flex-direction: column; gap: 0.625rem; }
.fit-tool, .zoom-tools, .map-notice {
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 0.875rem;
  background: var(--surface);
  box-shadow: var(--panel-shadow);
}
.map-tool {
  display: grid;
  width: 2.75rem;
  height: 2.75rem;
  place-items: center;
  border: 0;
  background: var(--surface);
  color: var(--text);
  font-size: 1.375rem;
}
.map-tool + .map-tool { border-top: 1px solid var(--border); }
.map-tool:not(:disabled):hover { background: var(--accent-subtle); color: var(--accent-text); }
.map-tool:disabled { opacity: 0.45; }
.map-notice {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  max-width: calc(100% - 2 * var(--space-edge));
  padding: 0.7rem 0.875rem;
  color: var(--text-muted);
  font-size: var(--text-small);
}
.map-notice button { border: 0; background: transparent; color: var(--accent-text); white-space: nowrap; }
:global(.njoy-map-pin) {
  position: relative;
  display: grid;
  width: 1.875rem;
  height: 1.875rem;
  place-items: center;
  padding: 0;
  border: 2px solid var(--surface);
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 3px 9px #17253855;
  color: var(--on-accent);
}
:global(.njoy-map-pin-dot) { width: 0.5rem; height: 0.5rem; border-radius: 50%; background: currentColor; }
:global(.njoy-map-pin-label) {
  position: absolute;
  bottom: calc(100% + 0.45rem);
  left: 50%;
  width: max-content;
  max-width: 13rem;
  overflow: hidden;
  padding: 0.4rem 0.65rem;
  transform: translateX(-50%);
  visibility: hidden;
  border: 1px solid var(--border);
  border-radius: 0.65rem;
  background: var(--surface);
  box-shadow: var(--panel-shadow);
  color: var(--text);
  font-size: var(--text-small);
  font-weight: 700;
  text-overflow: ellipsis;
  pointer-events: none;
}
:global(.njoy-map-pin:is(:hover, :focus-visible, .is-selected) .njoy-map-pin-label) { visibility: visible; }
:global(.njoy-map-pin.is-dimmed) { opacity: 0.45; }
:global(.njoy-map-pin.is-selected) {
  background: var(--map-selection);
  box-shadow: 0 0 0 2px var(--map-selection), 0 4px 12px #17253855;
  opacity: 1;
}
</style>
