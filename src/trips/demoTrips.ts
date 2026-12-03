export interface ChatMessage {
  id: number
  role: 'user' | 'assistant'
  text: string
}

export interface Trip {
  id: string
  title: string
  destination: string
  dateLabel: string
  status: 'draft' | 'complete'
  itinerary: { date: string; label: string; places: string[] }[]
  messages: ChatMessage[]
}

export const defaultChatHistory: ChatMessage[] = [
  { id: 1, role: 'user', text: '서울 근교로 여유롭게 다녀올 곳을 찾고 있어.' },
  { id: 2, role: 'assistant', text: '가평은 어떠세요? 아침고요수목원에서 산책하고 북한강 근처 카페에 들를 수 있어요.' },
]

export const demoTrips: Trip[] = [
  {
    id: 'gapyeong-winter',
    title: '가평 겨울 산책',
    destination: '경기 가평',
    dateLabel: '2026. 12. 19. – 12. 20.',
    status: 'draft',
    itinerary: [
      { date: '2026-12-19', label: '12월 19일', places: ['아침고요수목원', '북한강 카페 거리'] },
      { date: '2026-12-20', label: '12월 20일', places: ['청평호'] },
    ],
    messages: [
      { id: 1, role: 'user', text: '가평에서 겨울 풍경을 보며 산책하고 싶어.' },
      { id: 2, role: 'assistant', text: '아침고요수목원에서 산책하고, 북한강 카페 거리에서 쉬어 가는 코스가 어때요?' },
    ],
  },
  {
    id: 'gapyeong-autumn',
    title: '북한강 가을 나들이',
    destination: '경기 가평',
    dateLabel: '2026. 10. 17.',
    status: 'complete',
    itinerary: [
      { date: '2026-10-17', label: '10월 17일', places: ['청평호', '호명산'] },
    ],
    messages: [
      { id: 1, role: 'user', text: '북한강 근처에서 단풍을 볼 수 있는 당일치기 코스를 찾고 있어.' },
      { id: 2, role: 'assistant', text: '청평호를 둘러본 뒤 호명산에 들러 가을 풍경을 즐겨 보세요.' },
    ],
  },
]

export function findDemoTrip(id: unknown) {
  return demoTrips.find((trip) => trip.id === id)
}
