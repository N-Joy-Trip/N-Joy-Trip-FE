<script setup lang="ts">
import { computed, nextTick, onActivated, onBeforeUnmount, onDeactivated, ref, useTemplateRef, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { useSession } from '../auth/session'
import ChatPanel from '../components/ChatPanel.vue'
import PlaceDetail from '../components/PlaceDetail.vue'
import PlaceSearch from '../components/PlaceSearch.vue'
import PlanPanel from '../components/PlanPanel.vue'
import PlanPicker from '../components/PlanPicker.vue'
import PanelResizeHandle from '../components/PanelResizeHandle.vue'
import AttractionMap from '../components/AttractionMap.vue'
import SidePanel from '../components/SidePanel.vue'
import type { PlannerMenu } from '../plannerMenus'
import type { MapViewport, Place, PlaceCategory } from '../places/place'
import { loadAttraction, loadAttractionPage, placeSearchEnabled, searchAttractions, suggestAttractions } from '../places/attractions'
import { addPlanPlace, deletePlanPlace, getPlan, getPlanPlaces, movePlanPlace, savePlanPlaceMemo, updatePlan, type PlanInput, type TripPlan } from '../trips/plans'
import { getPlanCalendar, readPlanEntries, rememberPlanEntries, type PlanEntry, type TravelDates } from '../trips/tripPlan'

const props = defineProps<{ activeMenu?: PlannerMenu; planId?: number }>()
const emit = defineEmits<{ 'close-menu': [] }>()

const { member } = useSession()
const plan = ref<TripPlan>()
const planEntries = ref<PlanEntry[]>([])
const planLoading = ref(false)
const planError = ref('')
const placePending = ref(false)
const placeError = ref('')
const placesRefreshing = ref(false)
const placesRefreshNeeded = ref(false)
const planContent = useTemplateRef('planContent')
const highlightedDate = ref<string>()
const travelDates = computed<TravelDates>(() => {
  if (!plan.value?.startDate || !plan.value.endDate) return null
  return [plan.value.startDate, plan.value.endDate]
})
const calendar = computed(() => getPlanCalendar(travelDates.value, planEntries.value))
const pickerOpen = ref(false)
const pickerCreating = ref(false)
const pickerHeight = ref<number>()
const pickerTrigger = useTemplateRef('pickerTrigger')

async function openPicker() {
  if (pickerOpen.value) {
    await closePicker()
    return
  }
  pickerCreating.value = false
  pickerOpen.value = true
  await nextTick()
  document.querySelector<HTMLButtonElement>('#trip-picker-panel .close-button')?.focus()
}

async function closePicker() {
  pickerOpen.value = false
  await nextTick()
  pickerTrigger.value?.focus()
}

watch(() => props.activeMenu, (menu) => {
  if (menu !== 'Plan') pickerOpen.value = false
})
onDeactivated(() => { pickerOpen.value = false })

async function loadPlan() {
  const memberId = member.value?.id
  const planId = props.planId
  if (memberId === undefined || planId === undefined || planLoading.value || placePending.value) return
  planLoading.value = true
  planError.value = ''
  try {
    plan.value = await getPlan(planId)
    await refreshPlanPlaces(planId)
  } catch (failure) {
    plan.value = undefined
    planError.value = failure instanceof Error ? failure.message : '플랜을 불러오지 못했어요.'
  } finally {
    planLoading.value = false
  }
}

onActivated(() => { void loadPlan() })

async function savePlan(input: PlanInput) {
  if (!plan.value) return
  if (placePending.value || placesRefreshing.value) throw new Error('장소 일정 변경이 끝난 뒤 다시 저장해 주세요.')
  const id = plan.value.id
  placePending.value = true
  try {
    await updatePlan(id, input)
    plan.value = { id, ...input }
    setPlanEntries(planEntries.value.map((entry) => {
      if (entry.date && (!input.startDate || !input.endDate || entry.date < input.startDate || entry.date > input.endDate)) {
        return { ...entry, date: undefined }
      }
      return entry
    }))
  } finally {
    placePending.value = false
    if (placesRefreshNeeded.value && plan.value) void refreshPlanPlaces(plan.value.id)
  }
}

function setPlanEntries(entries: PlanEntry[]) {
  planEntries.value = entries
  if (member.value && plan.value) rememberPlanEntries(member.value.id, plan.value.id, entries)
}

async function refreshPlanPlaces(planId: number) {
  const memberId = member.value?.id
  if (memberId === undefined || plan.value?.id !== planId) return
  placesRefreshNeeded.value = true
  if (placePending.value || placesRefreshing.value) return

  placesRefreshing.value = true
  placeError.value = ''
  try {
    while (placesRefreshNeeded.value) {
      placesRefreshNeeded.value = false
      const entries = await getPlanPlaces(planId)
      if (member.value?.id !== memberId || plan.value?.id !== planId) return
      const localDrafts = new Map(readPlanEntries(memberId, planId)
        .filter(({ memoExists }) => !memoExists)
        .map(({ id, note }) => [id, note]))
      setPlanEntries(entries.map(({ memo, ...entry }) => ({
        ...entry,
        note: memo ?? localDrafts.get(entry.id) ?? '',
        memoExists: memo !== null,
      })))
    }
  } catch {
    placeError.value = '일정을 불러오지 못했어요.'
  } finally {
    placesRefreshing.value = false
  }
}

async function changeEntries(change: (planId: number) => Promise<PlanEntry[]>) {
  if (!plan.value || planLoading.value || placePending.value || placesRefreshing.value) return
  placePending.value = true
  placeError.value = ''
  try {
    setPlanEntries(await change(plan.value.id))
  } catch (failure) {
    placeError.value = failure instanceof Error ? failure.message : '장소 일정을 저장하지 못했어요.'
  } finally {
    placePending.value = false
    if (placesRefreshNeeded.value && plan.value) void refreshPlanPlaces(plan.value.id)
  }
}

function isInPlan(place: Place) {
  return planEntries.value.some((entry) => entry.place.id === place.id)
}

function addToPlan(place: Place) {
  if (isInPlan(place)) return
  void changeEntries(async (planId) => {
    const { id } = await addPlanPlace(planId, Number(place.id))
    return [...planEntries.value, { id: String(id), place, note: '', memoExists: false }]
  })
}

function removePlanEntry(entryId: string) {
  void changeEntries(async (planId) => {
    await deletePlanPlace(planId, entryId)
    return planEntries.value.filter(({ id }) => id !== entryId)
  })
}

function movePlanEntry(entryId: string, date?: string, beforeId?: string) {
  const entry = planEntries.value.find(({ id }) => id === entryId)
  if (!entry || entryId === beforeId) return
  void changeEntries(async (planId) => {
    await movePlanPlace(planId, entryId, date, beforeId)
    const entries = planEntries.value.filter(({ id }) => id !== entryId)
    const before = entries.findIndex(({ id }) => id === beforeId)
    entries.splice(before < 0 ? entries.length : before, 0, { ...entry, date })
    return entries
  })
}

async function savePlanNote(entryId: string, note: string) {
  const planId = plan.value?.id
  const memberId = member.value?.id
  const entry = planEntries.value.find(({ id }) => id === entryId)
  if (planId === undefined || memberId === undefined || !entry) throw new Error('여행 일정을 다시 열어 주세요.')
  if (planLoading.value || placePending.value || placesRefreshing.value) throw new Error('일정 변경이 끝나면 다시 저장해 주세요.')

  placePending.value = true
  try {
    await savePlanPlaceMemo(planId, entryId, note, entry.memoExists)
    if (plan.value?.id === planId && member.value?.id === memberId) {
      setPlanEntries(planEntries.value.map((item) => item.id === entryId ? { ...item, note, memoExists: true } : item))
    }
  } finally {
    placePending.value = false
    if (placesRefreshNeeded.value && plan.value) void refreshPlanPlaces(plan.value.id)
  }
}

const selectedPlace = ref<Place>()
const detailLoading = ref(false)
let detailRequestVersion = 0
const places = ref<Place[]>([])
const placesLoading = ref(false)
const placesError = ref(false)
const hasMorePlaces = ref(true)
let nextCursor: number | string | null = null
let requestVersion = 0
let searchTimer: ReturnType<typeof setTimeout> | undefined
let placeRequest: AbortController | undefined
const query = ref('')
const submittedQuery = ref('')
const category = ref<PlaceCategory>()
const scope = ref<MapViewport>()
const focusPlace = ref<Place>()
const suggestions = ref<Place[]>([])
const activeQuery = computed(() => placeSearchEnabled ? submittedQuery.value : query.value.trim())
const searchKey = computed(() => JSON.stringify([activeQuery.value, category.value, scope.value]))
const searchResults = computed(() => places.value)
const mapRoutes = computed(() => props.activeMenu === 'Place' ? [] : calendar.value.sections.flatMap(({ day, entries }) =>
  day && entries.length ? [{ date: day.date, places: entries.map(({ place }) => place) }] : [],
))
const mapPlaces = computed(() => {
  const markers = new Map(searchResults.value.map((place) => [place.id, place]))
  for (const { place } of planEntries.value) {
    if (!markers.has(place.id)) markers.set(place.id, place)
  }
  if (selectedPlace.value) markers.set(selectedPlace.value.id, selectedPlace.value)
  return [...markers.values()]
})

async function loadMorePlaces() {
  if (placesLoading.value || !hasMorePlaces.value) return
  const version = requestVersion
  const request = new AbortController()
  placeRequest = request
  placesLoading.value = true
  placesError.value = false
  try {
    const result = placeSearchEnabled
      ? await searchAttractions(typeof nextCursor === 'string' ? nextCursor : null, activeQuery.value,
        category.value, scope.value, request.signal)
      : await loadAttractionPage(typeof nextCursor === 'number' ? nextCursor : null, activeQuery.value,
        category.value, request.signal)
    if (version !== requestVersion) return
    places.value.push(...result.places)
    hasMorePlaces.value = result.hasNext
    nextCursor = result.nextCursor
  } catch {
    if (version === requestVersion && !request.signal.aborted) placesError.value = true
  } finally {
    if (placeRequest === request) placeRequest = undefined
    if (version === requestVersion) placesLoading.value = false
  }
}

function searchPlaces(delay = 0) {
  clearTimeout(searchTimer)
  requestVersion++
  placeRequest?.abort()
  nextCursor = null
  places.value = []
  hasMorePlaces.value = true
  placesLoading.value = false
  placesError.value = false
  closePlaceDetail()
  if (delay > 0) {
    placesLoading.value = true
    searchTimer = setTimeout(() => {
      placesLoading.value = false
      void loadMorePlaces()
    }, delay)
  } else {
    void loadMorePlaces()
  }
}

function submitSearch() {
  const keyword = query.value.trim()
  if (!placeSearchEnabled || (!scope.value && submittedQuery.value === keyword)) {
    searchPlaces()
    return
  }
  scope.value = undefined
  submittedQuery.value = keyword
}

function searchLocation(viewport: MapViewport) {
  scope.value = viewport
  submittedQuery.value = query.value.trim()
}

async function chooseSuggestion(place: Place) {
  query.value = place.name
  submittedQuery.value = place.name
  scope.value = undefined
  await nextTick()
  focusPlace.value = place
  void selectPlace(place)
}

watch(searchKey, () => searchPlaces(!placeSearchEnabled && activeQuery.value ? 250 : 0), { immediate: true })
watch([query, category, () => props.activeMenu], ([value, type, menu], _, onCleanup) => {
  suggestions.value = []
  const keyword = value.trim()
  if (!placeSearchEnabled || menu !== 'Place' || keyword.length < 2 || keyword === submittedQuery.value) return

  const request = new AbortController()
  const timer = setTimeout(async () => {
    try {
      const results = await suggestAttractions(keyword, type, request.signal)
      if (!request.signal.aborted) suggestions.value = results
    } catch {
      // A suggestion failure leaves the main search form available.
    }
  }, 180)
  onCleanup(() => {
    clearTimeout(timer)
    request.abort()
  })
})
onBeforeUnmount(() => {
  clearTimeout(searchTimer)
  placeRequest?.abort()
})

async function selectPlace(place: Place) {
  const version = ++detailRequestVersion
  selectedPlace.value = place
  detailLoading.value = true
  placeError.value = ''
  try {
    const detail = await loadAttraction(place.id)
    if (version === detailRequestVersion) selectedPlace.value = detail
  } catch {
    // Keep the list information visible if the detail request fails.
  } finally {
    if (version === detailRequestVersion) detailLoading.value = false
  }
}

function closePlaceDetail() {
  detailRequestVersion++
  detailLoading.value = false
  selectedPlace.value = undefined
}

const chatOpen = ref(false)
const chatMounted = ref(false)
const chat = useTemplateRef('chat')
const chatLauncher = useTemplateRef('chatLauncher')

async function openChat() {
  chatMounted.value = true
  chatOpen.value = true
  await nextTick()
  chat.value?.focusInput()
}

async function openRecommendedPlace(place: Place) {
  pickerOpen.value = false
  void selectPlace(place)
  await nextTick()
  document.querySelector<HTMLButtonElement>('#place-detail .close-button')?.focus()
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
    :class="{ 'planner--with-panel': activeMenu || pickerOpen }"
  >
    <AttractionMap
      :search-key="searchKey"
      :regional-search="placeSearchEnabled && activeMenu === 'Place'"
      :scope="scope"
      :focus-place="focusPlace"
      :places="mapPlaces"
      :routes="mapRoutes"
      :highlighted-date="activeMenu === 'Plan' ? highlightedDate : undefined"
      :selected-place="selectedPlace"
      details-panel-id="place-detail"
      @select-place="selectPlace"
      @search-location="searchLocation"
    />

    <div v-show="activeMenu || pickerOpen" class="side-panels">
      <SidePanel
        v-show="activeMenu && !pickerOpen"
        id="menu-panel"
        :title="activeMenu ?? ''"
        fixed-header
        :hide-close="activeMenu === 'Plan'"
        close-label="메뉴 패널 닫기"
        @close="emit('close-menu')"
      >
        <PlaceSearch
          v-if="activeMenu === 'Place'"
          v-model:query="query"
          v-model:category="category"
          :places="searchResults"
          :suggestions="suggestions"
          :enhanced="placeSearchEnabled"
          :loading="placesLoading"
          :error="placesError"
          :has-more="hasMorePlaces"
          :selected-place-id="selectedPlace?.id"
          details-panel-id="place-detail"
          @select-place="selectPlace"
          @load-more="loadMorePlaces"
          @search="submitSearch"
          @select-suggestion="chooseSuggestion"
        />
        <div v-else-if="activeMenu === 'Plan'" ref="planContent" class="plan-content">
          <PlanPanel
            v-if="plan"
            :plan="plan"
            :save-plan="savePlan"
            :calendar="calendar"
            :scroll-container="planContent"
            :selected-place-id="selectedPlace?.id"
            details-panel-id="place-detail"
            @open-details="selectPlace"
            @move-entry="movePlanEntry"
            @remove-entry="removePlanEntry"
            :save-note="savePlanNote"
            @highlight-day="highlightedDate = $event"
          />
          <div v-else-if="!member" class="plan-notice">
            <p>로그인하면 저장한 여행을 선택할 수 있어요.</p>
            <RouterLink :to="{ name: 'login' }">로그인</RouterLink>
          </div>
          <div v-else-if="planError" class="plan-notice">
            <p role="alert">{{ planError }}</p>
            <button type="button" @click="loadPlan">다시 불러오기</button>
          </div>
          <p v-else-if="planLoading" class="plan-notice" role="status">여행을 불러오는 중이에요.</p>
          <p v-if="placeError && !selectedPlace" class="place-error" role="alert">
            {{ placeError }}
            <button v-if="plan" type="button" @click="refreshPlanPlaces(plan.id)">일정 새로고침</button>
          </p>
        </div>
        <div v-if="activeMenu === 'Plan' && member" class="plan-picker-footer">
          <button
            ref="pickerTrigger"
            class="primary-action trip-picker-launcher"
            type="button"
            aria-label="여행 선택"
            title="여행 선택"
            aria-controls="trip-picker-panel"
            :aria-expanded="pickerOpen"
            @click="openPicker"
          ><span class="trip-picker-icon" aria-hidden="true"></span></button>
        </div>
      </SidePanel>

      <SidePanel
        v-if="pickerOpen"
        id="trip-picker-panel"
        class="trip-picker-panel"
        :style="pickerHeight === undefined ? undefined : { '--trip-picker-height': `${pickerHeight}px` }"
        title="여행 선택"
        close-label="여행 선택 닫기"
        fixed-header
        @close="closePicker"
        @keydown.esc.stop="closePicker"
      >
        <template #top>
          <PanelResizeHandle label="여행 선택 창 높이 조절" controls="trip-picker-panel" @resize="pickerHeight = $event" />
        </template>
        <template #actions>
          <button v-if="!pickerCreating" class="primary-action create-trip-button" type="button" @click="pickerCreating = true">
            <span aria-hidden="true">+</span> 새 여행
          </button>
        </template>
        <PlanPicker v-model:creating="pickerCreating" @select="closePicker" />
      </SidePanel>
    </div>

    <div class="planner-overlays" :class="{ 'planner-overlays--split': chatOpen && selectedPlace && !pickerOpen }">
      <SidePanel
        v-show="selectedPlace && !pickerOpen"
        :key="selectedPlace?.id"
        id="place-detail"
        class="place-detail-overlay"
        :title="selectedPlace?.name ?? ''"
        :inset="Boolean(activeMenu)"
        close-label="장소 상세 닫기"
        @close="closePlaceDetail"
      >
        <PlaceDetail
          v-if="selectedPlace"
          :place="selectedPlace"
          :loading="detailLoading"
          :in-plan="isInPlan(selectedPlace)"
          :can-add-to-plan="Boolean(plan) && !planLoading"
          :add-pending="placePending"
          @add-to-plan="addToPlan"
        />
        <p v-if="placeError" class="place-error" role="alert">{{ placeError }}</p>
      </SidePanel>

      <ChatPanel
        v-if="chatMounted"
        v-show="chatOpen"
        ref="chat"
        :open="chatOpen"
        :plan-id="plan?.id"
        :plan-error="plan ? undefined : planError"
        :plan-loading="planLoading"
        :refresh-itinerary="refreshPlanPlaces"
        @open-attraction="openRecommendedPlace"
        @close="closeChat"
      />
    </div>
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
  --side-width: 100%;
  --panel-share: 0;
  --panel-width: calc(100% * var(--panel-share));
  --panel-height: 0px;
  position: absolute;
  inset: 0;
  display: grid;
  grid-template: "panel map" minmax(0, 1fr) / var(--panel-width) minmax(0, 1fr);
  padding-inline-start: var(--rail-width);
}

.planner--with-panel { --panel-share: 0.3; --panel-height: 30%; }

@media (max-width: 58rem) {
  .planner { grid-template: "map" minmax(0, 1fr) "panel" var(--panel-height) / minmax(0, 1fr); }
}

.plan-notice { padding: var(--space-panel); color: var(--text-muted); }
.plan-content { display: flex; min-height: 0; flex: 1; flex-direction: column; overflow: auto; }
.place-error { margin: 0; padding: var(--space-panel); color: var(--danger-text); }
.plan-picker-footer { display: flex; flex: none; justify-content: flex-end; padding: var(--space-panel); }
.trip-picker-launcher {
  display: grid;
  width: 3rem;
  height: 3rem;
  place-items: center;
  border: 1px solid var(--accent);
  border-radius: 50%;
  background: var(--accent-subtle);
  color: var(--accent-text);
  box-shadow: var(--panel-shadow);
}
.trip-picker-launcher:hover, .trip-picker-launcher[aria-expanded='true'] { background: var(--accent); color: var(--on-accent); }
.trip-picker-icon { position: relative; width: 1.15rem; height: 1.25rem; border: 2px solid currentColor; border-radius: 0.25rem; }
.trip-picker-icon::before, .trip-picker-icon::after { position: absolute; left: 0.16rem; right: 0.16rem; height: 2px; border-radius: 1px; background: currentColor; content: ''; }
.trip-picker-icon::before { top: 0.26rem; }
.trip-picker-icon::after { top: 0.59rem; }

.side-panels {
  grid-area: panel;
  display: flex;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: var(--surface);
}

.side-panels > .trip-picker-panel {
  align-self: flex-end;
  --trip-picker-max-height: min(26rem, 65dvh);
  height: clamp(min(10rem, var(--trip-picker-max-height)), var(--trip-picker-height, min(14rem, 50dvh)), var(--trip-picker-max-height));
}

.create-trip-button { min-height: 2rem; padding-inline: 0.55rem; border: 1px solid var(--accent); border-radius: var(--radius-control); font-size: var(--text-small); }

@media (max-width: 58rem) {
  .side-panels { border-top: 1px solid var(--border); }
  .side-panels > .trip-picker-panel { height: 100%; }
}

.place-detail-overlay {
  position: absolute;
  z-index: 3;
  inset-block: 0;
  inset-inline-start: calc(var(--rail-width) + (100% - var(--rail-width)) * var(--panel-share));
  width: min(21rem, calc((100% - var(--rail-width)) * 0.32));
}

.place-detail-overlay.side-panel--inset { margin-inline-start: var(--panel-gap); }

@media (max-width: 58rem) {
  .place-detail-overlay {
    inset-inline-start: var(--rail-width);
    inset-block-end: var(--panel-height);
    width: min(21rem, calc((100% - var(--rail-width)) * 0.82));
  }
}

.planner-overlays { display: contents; }

@media (max-width: 75rem) {
  .planner-overlays--split {
    position: absolute;
    z-index: 4;
    inset-block: var(--chat-edge);
    inset-inline: calc(var(--rail-width) + var(--chat-edge)) var(--chat-edge);
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: var(--panel-gap);
    pointer-events: none;
  }

  .planner-overlays--split > .place-detail-overlay,
  .planner-overlays--split > :deep(.chat-panel) {
    position: relative;
    inset: auto;
    width: min(28rem, 100%);
    pointer-events: auto;
  }

  .planner-overlays--split > .place-detail-overlay {
    flex: 1;
    min-height: 0;
    margin: 0;
    border-radius: var(--radius-card);
  }

  .planner-overlays--split > :deep(.chat-panel) { flex: none; }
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
