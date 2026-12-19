import { apiRequest } from '../api/client'
import type { Place, PlaceCategory } from './demoPlaces'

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
  articles: { url: string; title: string; imageUrl: string | null; publishedAt: string | null }[]
}

export type AttractionInput = Omit<AttractionResponse, 'id'>

interface AttractionSummary {
  attractionId: number
  name: string
  address: string
  imageUrl: string | null
  latitude: number
  longitude: number
  type: AttractionType
}

interface AttractionPage {
  content: AttractionSummary[]
  nextCursor: number | null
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

function toPlace(attraction: AttractionSummary): Place {
  return {
    id: String(attraction.attractionId),
    name: attraction.name,
    category: categoryByType[attraction.type],
    area: attraction.address,
    imageUrl: attraction.imageUrl ?? undefined,
    x: Math.min(0.95, Math.max(0.05, (attraction.longitude - 124) / 8)),
    y: Math.min(0.95, Math.max(0.05, (39 - attraction.latitude) / 6)),
    address: attraction.address,
  }
}

export async function loadAttractionPage(cursor: number | null, name: string, category?: PlaceCategory) {
  const params = new URLSearchParams({ size: '20' })
  if (cursor !== null) params.set('cursor', String(cursor))
  if (name.trim()) params.set('name', name.trim())
  if (category) params.set('type', typeByCategory[category])
  const result = await apiRequest<AttractionPage>(`/api/attractions?${params}`)
  return { places: result.content.map(toPlace), nextCursor: result.nextCursor, hasNext: result.hasNext }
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
