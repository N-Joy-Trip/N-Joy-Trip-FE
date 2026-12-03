<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import ChatPanel from '../components/ChatPanel.vue'
import PlaceDetail from '../components/PlaceDetail.vue'
import PlaceSearch from '../components/PlaceSearch.vue'
import SampleMap from '../components/SampleMap.vue'
import SidePanel from '../components/SidePanel.vue'
import type { PlannerMenu } from '../plannerMenus'
import { findPlacesInBounds, garden, type MapBounds, type Place, type PlaceCategory } from '../places/demoPlaces'
import type { Trip } from '../trips/demoTrips'

const props = defineProps<{ activeMenu?: PlannerMenu; trip?: Trip }>()
const emit = defineEmits<{ 'close-menu': [] }>()

const selectedPlace = ref<Place>()
const placesWithoutDates = ref<Place[]>([])
const query = ref('')
const category = ref<PlaceCategory>()
const mapBounds = ref<MapBounds>()
const searchResults = computed(() =>
  mapBounds.value ? findPlacesInBounds(mapBounds.value, query.value, category.value) : [],
)
const mapPlaces = computed(() => props.activeMenu === 'Place' ? searchResults.value : [selectedPlace.value ?? garden])
const chatOpen = ref(false)
const chatMounted = ref(false)
const chatLauncher = useTemplateRef('chatLauncher')

function isInPlan(place: Place) {
  return placesWithoutDates.value.some((entry) => entry.id === place.id) ||
    (props.trip?.itinerary.some((day) => day.places.includes(place.name)) ?? false)
}

function addToPlan(place: Place) {
  if (!isInPlan(place)) placesWithoutDates.value.push(place)
}

function openChat() {
  chatMounted.value = true
  chatOpen.value = true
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
      :selected-place="selectedPlace"
      :compact-markers="activeMenu === 'Place'"
      details-panel-id="place-detail"
      @bounds-change="mapBounds = $event"
      @select-place="selectedPlace = $event"
    />

    <h2 v-if="trip" class="trip-title">{{ trip.title }}</h2>

    <div v-show="activeMenu || selectedPlace" class="side-panels">
      <SidePanel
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
          :selected-place-id="selectedPlace?.id"
          details-panel-id="place-detail"
          @select-place="selectedPlace = $event"
        />
        <div v-else-if="activeMenu === 'Plan' && (trip || placesWithoutDates.length)" class="itinerary">
          <section v-for="day in trip?.itinerary" :key="day.date">
            <h3><time :datetime="day.date">{{ day.label }}</time></h3>
            <ol>
              <li v-for="place in day.places" :key="place">{{ place }}</li>
            </ol>
          </section>
          <section v-if="placesWithoutDates.length">
            <h3>날짜 미지정</h3>
            <ul>
              <li v-for="place in placesWithoutDates" :key="place.id">{{ place.name }}</li>
            </ul>
          </section>
        </div>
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
      :initial-messages="trip?.messages"
      @close="closeChat"
    />
    <button
      v-show="!chatOpen"
      ref="chatLauncher"
      class="chat-launcher"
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

.trip-title {
  position: absolute;
  top: var(--space-edge);
  right: var(--space-edge);
  margin: 0;
  padding: 0.625rem 0.875rem;
  border-radius: 0.625rem;
  background: var(--surface);
  box-shadow: var(--panel-shadow);
  font-size: 1rem;
}

.itinerary { display: grid; gap: 1rem; padding: 1rem; }
.itinerary h3 { margin: 0 0 0.5rem; font-size: 1rem; }
.itinerary :is(ol, ul) { margin: 0; padding-inline-start: 1.25rem; }
.itinerary li { padding-block: 0.25rem; }

.chat-launcher {
  position: absolute;
  z-index: 3;
  right: var(--space-edge);
  bottom: var(--space-edge);
  display: grid;
  width: 3.5rem;
  height: 3.5rem;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: var(--accent);
  color: white;
  box-shadow: 0 6px 18px #1645a54d;
}

.chat-launcher:hover { background: #174dbb; }
.chat-icon { position: relative; display: grid; width: 1.5rem; height: 1.2rem; place-items: center; border: 2px solid currentColor; border-radius: 0.45rem; }
.chat-icon::after { position: absolute; bottom: -0.285rem; left: 0.25rem; width: 0.4rem; height: 0.4rem; transform: skewY(-40deg); border-bottom: 2px solid currentColor; border-left: 2px solid currentColor; background: inherit; content: ''; }
.chat-icon span { width: 0.15rem; height: 0.15rem; border-radius: 50%; background: currentColor; box-shadow: -0.25rem 0 currentColor, 0.25rem 0 currentColor; }
</style>
