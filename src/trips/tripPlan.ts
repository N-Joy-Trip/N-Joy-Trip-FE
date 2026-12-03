import { eachDayOfInterval, format, parseISO } from 'date-fns'
import { ko } from 'date-fns/locale'
import type { Place } from '../places/demoPlaces'
import type { Trip } from './demoTrips'

export type TravelDates = [start: string, end: string] | null

export interface PlanEntry {
  id: string
  place: Place
  date?: string
  note: string
}

export function makeInitialPlan(trip?: Trip) {
  const itinerary = trip?.itinerary ?? []
  const start = itinerary[0]?.date
  const end = itinerary.at(-1)?.date
  const dates: TravelDates = start && end ? [start, end] : null
  const entries: PlanEntry[] = itinerary.flatMap(({ date, places }) =>
    places.map((place, index) => ({ id: `${date}-${index}-${place.id}`, place, date, note: '' })),
  )

  return { dates, entries }
}

function getTravelDays(dates: TravelDates) {
  if (!dates) return []

  return eachDayOfInterval({ start: parseISO(dates[0]), end: parseISO(dates[1]) }).map((day, index) => ({
    date: format(day, 'yyyy-MM-dd'),
    label: format(day, 'M월 d일 EEEE', { locale: ko }),
    number: index + 1,
  }))
}

export function getPlanCalendar(dates: TravelDates, entries: readonly PlanEntry[]) {
  const days = getTravelDays(dates)
  const dated = days.map((day) => ({ day, entries: [] as PlanEntry[] }))
  const byDate = new Map(dated.map((section) => [section.day.date, section.entries]))
  const unscheduled: PlanEntry[] = []

  for (const entry of entries) {
    const group = byDate.get(entry.date ?? '') ?? unscheduled
    group.push(entry)
  }

  return { days, sections: unscheduled.length ? [...dated, { day: null, entries: unscheduled }] : dated }
}

export type PlanCalendar = ReturnType<typeof getPlanCalendar>
