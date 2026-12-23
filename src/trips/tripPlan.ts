import { eachDayOfInterval, format, parseISO } from 'date-fns'
import { ko } from 'date-fns/locale'
import type { Place } from '../places/place'

export type TravelDates = [start: string, end: string] | null

export interface PlanEntry {
  id: string
  place: Place
  date?: string
  note: string
  memoExists: boolean
}

function entriesKey(memberId: number, planId: number) {
  return `njoytrip:plan-entries:${memberId}:${planId}`
}

export function readPlanEntries(memberId: number, planId: number): PlanEntry[] {
  try {
    const entries = JSON.parse(localStorage.getItem(entriesKey(memberId, planId)) ?? '[]')
    return Array.isArray(entries) ? entries : []
  } catch {
    return []
  }
}

export function rememberPlanEntries(memberId: number, planId: number, entries: PlanEntry[]) {
  try {
    localStorage.setItem(entriesKey(memberId, planId), JSON.stringify(entries))
  } catch {
    // Keep showing the saved place during this visit if browser storage is unavailable.
  }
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
