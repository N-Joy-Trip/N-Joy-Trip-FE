import { apiRequest } from '../api/client'
import type { MapViewport, Place, PlaceCategory } from './place'

export type AttractionType = 'TOURIST_SPOT' | 'CULTURAL_FACILITY' | 'FESTIVAL' | 'LEISURE_SPORTS'
  | 'ACCOMMODATION' | 'SHOPPING' | 'RESTAURANT'

export interface AttractionResponse {
  id: number
  contentId: string | null
  name: string
  description: string | null
  imageUrl: string | null
  type: AttractionType
  latitude: number
  longitude: number
  address: string
  operatingHours: string | null
  closedDays: string | null
  phoneNumber: string | null
  parkingAvailable: boolean | null
  operatingFacts?: { label: string; value: string }[]
  articles: { url: string; title: string; imageUrl: string | null; publishedAt: string | null }[]
}

export type AttractionInput = Omit<AttractionResponse, 'id' | 'operatingFacts'>

export interface AttractionSummary {
  attractionId: number
  name: string
  address: string
  imageUrl: string | null
  latitude: number
  longitude: number
  type: AttractionType
  distanceKm?: number | null
}

interface AttractionPage<Cursor = number> {
  content: AttractionSummary[]
  nextCursor: Cursor | null
  hasNext: boolean
}

const categoryByType: Record<AttractionType, PlaceCategory> = {
  TOURIST_SPOT: '관광지',
  CULTURAL_FACILITY: '문화시설',
  FESTIVAL: '축제-공연',
  LEISURE_SPORTS: '레포츠',
  ACCOMMODATION: '숙박',
  SHOPPING: '쇼핑',
  RESTAURANT: '음식점',
}

const typeByCategory = Object.fromEntries(
  Object.entries(categoryByType).map(([type, category]) => [category, type]),
) as Record<PlaceCategory, AttractionType>

export function toPlace(attraction: AttractionSummary): Place {
  return {
    id: String(attraction.attractionId),
    name: attraction.name,
    category: categoryByType[attraction.type],
    area: attraction.address,
    imageUrl: attraction.imageUrl ?? undefined,
    location: { latitude: attraction.latitude, longitude: attraction.longitude },
    address: attraction.address,
    distanceKm: attraction.distanceKm ?? undefined,
  }
}

function toDiscoverablePlaces(attractions: AttractionSummary[]): Place[] {
  return attractions.filter((attraction) => attraction.type !== 'FESTIVAL').map(toPlace)
}

export async function loadAttractionPage(cursor: number | null, name: string, category?: PlaceCategory, signal?: AbortSignal) {
  const params = new URLSearchParams({ size: '20' })
  if (cursor !== null) params.set('cursor', String(cursor))
  if (name.trim()) params.set('name', name.trim())
  if (category) params.set('type', typeByCategory[category])
  const result = await apiRequest<AttractionPage>(`/api/attractions?${params}`, { signal })
  return { places: toDiscoverablePlaces(result.content), nextCursor: result.nextCursor, hasNext: result.hasNext }
}

export const placeSearchEnabled = import.meta.env.VITE_ATTRACTION_SEARCH_ENABLED === 'true'

export async function searchAttractions(cursor: string | null, query: string, category: PlaceCategory | undefined,
  scope: MapViewport | undefined, signal?: AbortSignal) {
  const params = new URLSearchParams({ size: '20', q: query.trim() })
  if (cursor !== null) params.set('cursor', cursor)
  if (category) params.set('type', typeByCategory[category])
  if (scope) {
    params.set('north', String(scope.north))
    params.set('south', String(scope.south))
    params.set('east', String(scope.east))
    params.set('west', String(scope.west))
    params.set('latitude', String(scope.latitude))
    params.set('longitude', String(scope.longitude))
  }
  const result = await apiRequest<AttractionPage<string>>(`/api/attractions/search?${params}`, { signal })
  return { places: toDiscoverablePlaces(result.content), nextCursor: result.nextCursor, hasNext: result.hasNext }
}

export async function suggestAttractions(query: string, category?: PlaceCategory, signal?: AbortSignal) {
  const params = new URLSearchParams({ q: query.trim() })
  if (category) params.set('type', typeByCategory[category])
  const results = await apiRequest<AttractionSummary[]>(`/api/attractions/suggestions?${params}`, { signal })
  return toDiscoverablePlaces(results)
}

export async function loadAttraction(id: string): Promise<Place> {
  const attraction = await getAttraction(id)
  return {
    ...toPlace({ ...attraction, attractionId: attraction.id }),
    description: attraction.description ?? undefined,
    openingHours: attraction.operatingHours ?? undefined,
    closedDays: attraction.closedDays ?? undefined,
    phone: attraction.phoneNumber ?? undefined,
    parking: attraction.parkingAvailable ?? undefined,
    operatingFacts: attraction.operatingFacts,
    articles: attraction.articles,
  }
}

export function getAttraction(id: string) {
  return apiRequest<AttractionResponse>(`/api/attractions/${encodeURIComponent(id)}`)
}

export function createAttraction(input: AttractionInput) {
  return apiRequest<AttractionResponse>('/api/attractions', {
    method: 'POST', body: JSON.stringify(input),
  })
}

export function updateAttraction(id: number, input: AttractionInput) {
  return apiRequest<AttractionResponse>(`/api/attractions/${id}`, {
    method: 'PATCH', body: JSON.stringify(input),
  })
}

export function deleteAttraction(id: number) {
  return apiRequest<void>(`/api/attractions/${id}`, { method: 'DELETE' })
}
