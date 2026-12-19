<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, ref, useTemplateRef, watch } from 'vue'
import ChatPanel from '../components/ChatPanel.vue'
import PlaceDetail from '../components/PlaceDetail.vue'
import PlaceSearch from '../components/PlaceSearch.vue'
import SampleMap from '../components/SampleMap.vue'
import SidePanel from '../components/SidePanel.vue'
import type { PlannerMenu } from '../plannerMenus'
import { type Place, type PlaceCategory } from '../places/demoPlaces'
import { loadAttraction, loadAttractionPage } from '../places/attractions'
import type { Trip } from '../trips/demoTrips'
import { getPlanCalendar, makeInitialPlan } from '../trips/tripPlan'

const PlanPanel = defineAsyncComponent(() => import('../components/PlanPanel.vue'))
const props = defineProps<{ activeMenu?: PlannerMenu; trip?: Trip }>()
const emit = defineEmits<{ 'close-menu': [] }>()

const initialPlan = makeInitialPlan(props.trip)
const planTitle = ref(props.trip?.title ?? '')
const travelDates = ref(initialPlan.dates)
const planEntries = ref(initialPlan.entries)
const planCalendar = computed(() => getPlanCalendar(travelDates.value, planEntries.value))
const highlightedDate = ref<string>()
const selectedPlace = ref<Place>()
const places = ref<Place[]>([])
const placesLoading = ref(false)
const placesError = ref(false)
const hasMorePlaces = ref(true)
let nextCursor: number | null = null
let requestVersion = 0
let searchTimer: ReturnType<typeof setTimeout> | undefined
const query = ref('')
const category = ref<PlaceCategory>()
const searchResults = computed(() => places.value)
const mapRoutes = computed(() => props.activeMenu === 'Place' ? [] : planCalendar.value.sections.flatMap(({ day, entries }) =>
  day && entries.length ? [{ date: day.date, places: entries.map((entry) => entry.place) }] : [],
))
const mapPlaces = computed(() => {
  if (props.activeMenu === 'Place') return searchResults.value

  const places = new Map(planEntries.value.map(({ place }) => [place.id, place]))
  if (selectedPlace.value) places.set(selectedPlace.value.id, selectedPlace.value)
  return [...places.values()]
})

async function loadMorePlaces() {
  if (placesLoading.value || !hasMorePlaces.value) return
  const version = requestVersion
  placesLoading.value = true
  placesError.value = false
  try {
    const result = await loadAttractionPage(nextCursor, query.value, category.value)
    if (version !== requestVersion) return
    places.value.push(...result.places)
    hasMorePlaces.value = result.hasNext
    nextCursor = result.nextCursor
  } catch {
    if (version === requestVersion) placesError.value = true
  } finally {
    if (version === requestVersion) placesLoading.value = false
  }
}

watch([query, category], () => {
  clearTimeout(searchTimer)
  requestVersion++
  nextCursor = null
  places.value = []
  hasMorePlaces.value = true
  placesLoading.value = false
  searchTimer = setTimeout(loadMorePlaces, query.value ? 250 : 0)
}, { immediate: true })

async function selectPlace(place: Place) {
  selectedPlace.value = place
  try {
    selectedPlace.value = await loadAttraction(place.id)
  } catch {
    // Keep the list information visible if the detail request fails.
  }
}
const chatOpen = ref(false)
const chatMounted = ref(false)
const chat = useTemplateRef('chat')
const chatLauncher = useTemplateRef('chatLauncher')

function isInPlan(place: Place) {
  return planEntries.value.some((entry) => entry.place.id === place.id)
}

function addToPlan(place: Place) {
  if (!isInPlan(place)) planEntries.value.push({ id: place.id, place, note: '' })
}

function savePlanNote(entryId: string, note: string) {
  const entry = planEntries.value.find((item) => item.id === entryId)
  if (entry) entry.note = note
}

function removePlanEntry(entryId: string) {
  planEntries.value = planEntries.value.filter((entry) => entry.id !== entryId)
}

function movePlanEntry(entryId: string, date: string, beforeEntryId?: string) {
  const dates = travelDates.value
  if (!dates || date < dates[0] || date > dates[1]) return

  const entries = planEntries.value
  const index = entries.findIndex((entry) => entry.id === entryId)
  const entry = entries[index]
  if (!entry) return

  const beforeIndex = beforeEntryId ? entries.findIndex((item) => item.id === beforeEntryId && item.date === date) : entries.length
  if (beforeIndex < 0 || beforeIndex === index) return

  entries.splice(index, 1)
  entries.splice(beforeIndex > index ? beforeIndex - 1 : beforeIndex, 0, { ...entry, date })
}

async function openChat() {
  chatMounted.value = true
  chatOpen.value = true
  await nextTick()
  chat.value?.focusInput()
}

async function closeChat() {
  chatOpen.value = false
  await nextTick()
  chatLauncher.value?.focus()
}
</script>

<template>
  <main
    class="planner"
    :style="{ '--open-panel-count': Number(Boolean(activeMenu)) + Number(Boolean(selectedPlace)) }"
  >
    <SampleMap
      :places="mapPlaces"
      :routes="mapRoutes"
      :selected-place="selectedPlace"
      :compact-markers="activeMenu === 'Place' || mapPlaces.length > 1"
      :focus-selected="activeMenu === 'Place'"
      :highlighted-date="activeMenu === 'Plan' ? highlightedDate : undefined"
      details-panel-id="place-detail"
      @select-place="selectPlace"
    />

    <div v-show="activeMenu || selectedPlace" class="side-panels">
      <SidePanel
        v-slot="{ scrollContainer }"
        v-show="activeMenu"
        id="menu-panel"
        :title="activeMenu ?? ''"
        :fixed-header="activeMenu === 'Place'"
        close-label="메뉴 패널 닫기"
        @close="emit('close-menu')"
      >
        <PlaceSearch
          v-if="activeMenu === 'Place'"
          v-model:query="query"
          v-model:category="category"
          :places="searchResults"
          :loading="placesLoading"
          :error="placesError"
          :has-more="hasMorePlaces"
          :selected-place-id="selectedPlace?.id"
          details-panel-id="place-detail"
          @select-place="selectPlace"
          @load-more="loadMorePlaces"
        />
        <PlanPanel
          v-else-if="activeMenu === 'Plan'"
          v-model:title="planTitle"
          v-model:dates="travelDates"
          :calendar="planCalendar"
          :scroll-container="scrollContainer"
          :selected-place-id="selectedPlace?.id"
          details-panel-id="place-detail"
          @save-note="savePlanNote"
          @move-entry="movePlanEntry"
          @remove-entry="removePlanEntry"
          @open-details="selectedPlace = $event"
          @highlight-day="highlightedDate = $event"
        />
      </SidePanel>

      <SidePanel
        v-show="selectedPlace"
        :key="selectedPlace?.id"
        id="place-detail"
        :title="selectedPlace?.name ?? ''"
        :inset="Boolean(activeMenu)"
        close-label="장소 상세 닫기"
        @close="selectedPlace = undefined"
      >
        <PlaceDetail
          v-if="selectedPlace"
          :place="selectedPlace"
          :in-plan="isInPlan(selectedPlace)"
          @add-to-plan="addToPlan"
        />
      </SidePanel>
    </div>

    <ChatPanel
      v-if="chatMounted"
      v-show="chatOpen"
      ref="chat"
      :initial-messages="trip?.messages"
      @close="closeChat"
    />
    <button
      v-show="!chatOpen"
      ref="chatLauncher"
      class="chat-launcher primary-action"
      :class="{ 'chat-launcher--secondary': activeMenu || selectedPlace }"
      type="button"
      aria-label="여행 채팅 열기"
      @click="openChat"
    >
      <span class="chat-icon" aria-hidden="true"><span></span></span>
    </button>
  </main>
</template>

<style scoped>
.planner {
  --chat-edge: max(0.5rem, var(--space-edge) - 0.375rem);
  --panel-gap: 0.75rem;
  --side-width: min(21rem, (100vw - var(--rail-width) - max(var(--space-edge), var(--panel-gap))) / 2);
  --open-panel-gap: calc(var(--panel-gap) * max(0, var(--open-panel-count) - 1));
  --left-overlay-width: calc(var(--rail-width) + var(--side-width) * var(--open-panel-count) + var(--open-panel-gap));
  position: absolute;
  inset: 0;
}

.side-panels {
  position: absolute;
  z-index: 3;
  inset: 0 auto 0 var(--rail-width);
  display: flex;
  gap: var(--panel-gap);
}

.chat-launcher {
  position: absolute;
  z-index: 3;
  right: var(--chat-edge);
  bottom: var(--chat-edge);
  display: grid;
  width: 3.5rem;
  height: 3.5rem;
  place-items: center;
  border: 0;
  border-radius: 50%;
  box-shadow: var(--panel-shadow);
}

.chat-launcher--secondary {
  border: 1px solid var(--accent);
  background: var(--accent-subtle);
  color: var(--accent-text);
}
.chat-launcher--secondary:hover { color: var(--on-accent); }
.chat-icon { position: relative; display: grid; width: 1.5rem; height: 1.2rem; place-items: center; border: 2px solid currentColor; border-radius: 0.45rem; }
.chat-icon::after { position: absolute; bottom: -0.285rem; left: 0.25rem; width: 0.4rem; height: 0.4rem; transform: skewY(-40deg); border-bottom: 2px solid currentColor; border-left: 2px solid currentColor; background: inherit; content: ''; }
.chat-icon span { width: 0.15rem; height: 0.15rem; border-radius: 50%; background: currentColor; box-shadow: -0.25rem 0 currentColor, 0.25rem 0 currentColor; }
</style>
