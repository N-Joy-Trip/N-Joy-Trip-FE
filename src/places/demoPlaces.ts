export const placeCategories = ['관광지', '문화시설', '축제-공연', '레포츠', '숙박', '쇼핑', '음식점'] as const

export type PlaceCategory = (typeof placeCategories)[number]

export interface Place {
  id: string
  name: string
  category: PlaceCategory
  area: string
  description?: string
  photoIndex: number
  x: number
  y: number
  address?: string
  openingHours?: string
  closedDays?: string
  phone?: string
  parking?: boolean
}

export interface MapBounds {
  left: number
  right: number
  top: number
  bottom: number
}

export const garden: Place = {
  id: 'morning-calm', name: '아침고요수목원', category: '관광지', area: '가평군 상면',
  description: '숲길을 따라 계절마다 다른 정원을 둘러볼 수 있어요.', photoIndex: 0, x: 0.52, y: 0.43,
  address: '경기도 가평군 상면 수목원로 432',
  openingHours: '08:30–19:00 (행사 기간 변동)',
  closedDays: '연중무휴',
  phone: '1544-6703',
  parking: true,
}

export const demoPlaces: readonly Place[] = [
  garden,
  {
    id: 'riverside-gallery', name: '북한강 갤러리', category: '문화시설', area: '가평군 청평면',
    description: '작은 전시실과 야외 조각 마당을 둘러보세요.', photoIndex: 1, x: 0.66, y: 0.32,
  },
  {
    id: 'river-stage', name: '강가 어쿠스틱 공연', category: '축제-공연', area: '가평군 가평읍',
    description: '해 질 무렵 강가에서 즐기는 야외 음악 공연이에요.', photoIndex: 2, x: 0.8, y: 0.4,
  },
  {
    id: 'lake-kayak', name: '청평호 카약 체험', category: '레포츠', area: '가평군 설악면',
    description: '잔잔한 호수에서 물길을 따라 카약을 타요.', photoIndex: 3, x: 0.8, y: 0.62,
  },
  {
    id: 'lake-stay', name: '호숫가 숲속 스테이', category: '숙박', area: '가평군 청평면',
    description: '호숫가 데크와 큰 창이 있는 조용한 숙소예요.', photoIndex: 4, x: 0.69, y: 0.66,
  },
  {
    id: 'local-market', name: '가평 로컬마켓', category: '쇼핑', area: '가평군 가평읍',
    photoIndex: 5, x: 0.73, y: 0.46,
  },
  {
    id: 'tofu-kitchen', name: '상면 두부밥상', category: '음식점', area: '가평군 상면',
    description: '따뜻한 두부찌개와 제철 반찬을 내는 한식집이에요.', photoIndex: 6, x: 0.59, y: 0.51,
  },
  {
    id: 'lake-walk', name: '청평호 산책길', category: '관광지', area: '가평군 청평면',
    description: '소나무 그늘을 지나 호수 풍경을 감상할 수 있어요.', photoIndex: 7, x: 0.71, y: 0.55,
  },
  {
    id: 'sudong-valley', name: '수동계곡 산책길', category: '관광지', area: '남양주시 수동면',
    description: '계곡과 숲을 따라 걷는 산책길이에요.', photoIndex: 7, x: 0.2, y: 0.47,
  },
]

function normalizeSearch(text: string) {
  return text.toLowerCase().replace(/\s+/g, '')
}

export function findPlacesInBounds(bounds: MapBounds, query: string, category?: PlaceCategory) {
  const keyword = normalizeSearch(query)

  return demoPlaces.filter((place) =>
    place.x >= bounds.left && place.x <= bounds.right &&
    place.y >= bounds.top && place.y <= bounds.bottom &&
    (!category || place.category === category) &&
    normalizeSearch([place.name, place.category, place.area, place.address, place.description].join(' ')).includes(keyword),
  )
}
