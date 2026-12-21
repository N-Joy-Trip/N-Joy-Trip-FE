export const placeCategories = ['관광지', '문화시설', '레포츠', '숙박', '쇼핑', '음식점'] as const

export type PlaceCategory = (typeof placeCategories)[number] | '축제-공연'

export interface Place {
  id: string
  name: string
  category: PlaceCategory
  area: string
  description?: string
  location?: { latitude: number; longitude: number }
  address?: string
  distanceKm?: number
  openingHours?: string
  closedDays?: string
  phone?: string
  parking?: boolean
  operatingFacts?: { label: string; value: string }[]
  imageUrl?: string
  articles?: { url: string; title: string; imageUrl: string | null }[]
}

export type MapViewport = {
  north: number
  south: number
  east: number
  west: number
  latitude: number
  longitude: number
}
