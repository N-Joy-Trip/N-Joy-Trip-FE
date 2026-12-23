import { apiRequest } from '../api/client'
import { toPlace, type AttractionSummary } from '../places/attractions'

export type PlanInput = { title: string; startDate: string | null; endDate: string | null }
export type TripPlan = PlanInput & { id: number }
const plans = '/api/trips/plans'
const planPath = (id: number) => `${plans}/${id}`

export function listPlans(page = 0) {
  return apiRequest<{ content: TripPlan[]; totalPages: number }>(`${plans}?page=${page}&size=20`)
}

export function getPlan(id: number) {
  return apiRequest<TripPlan>(planPath(id))
}

export function createPlan(input: PlanInput) {
  return apiRequest<{ id: number }>(plans, { method: 'POST', body: JSON.stringify(input) })
}

export function updatePlan(id: number, input: PlanInput) {
  return apiRequest<void>(planPath(id), { method: 'PATCH', body: JSON.stringify(input) })
}

export function deletePlan(id: number) {
  return apiRequest<void>(planPath(id), { method: 'DELETE' })
}

type TripPlace = { id: number; visitDate: string | null; memo: string | null; attraction: AttractionSummary }

export async function getPlanPlaces(planId: number) {
  const places = await apiRequest<TripPlace[]>(`${planPath(planId)}/places`)
  return places.map(({ id, visitDate, memo, attraction }) => ({
    id: String(id), date: visitDate ?? undefined, memo, place: toPlace(attraction),
  }))
}

export function addPlanPlace(planId: number, attractionId: number) {
  return apiRequest<{ id: number }>(`${planPath(planId)}/places`, {
    method: 'POST', body: JSON.stringify({ attractionId }),
  })
}

export function savePlanPlaceMemo(planId: number, placeId: string, memo: string, memoExists: boolean) {
  return apiRequest<void>(`${planPath(planId)}/places/${placeId}/memo`, {
    method: memoExists ? 'PATCH' : 'POST',
    body: JSON.stringify({ memo }),
  })
}

export function deletePlanPlace(planId: number, placeId: string) {
  return apiRequest<void>(`${planPath(planId)}/places/${placeId}`, { method: 'DELETE' })
}

export function movePlanPlace(planId: number, placeId: string, date?: string, beforeId?: string) {
  return apiRequest<void>(`${planPath(planId)}/places/order`, {
    method: 'PATCH',
    body: JSON.stringify({
      placeId: Number(placeId),
      visitDate: date ?? null,
      beforePlaceId: beforeId ? Number(beforeId) : null,
    }),
  })
}

export function parsePlanId(value: unknown): number | undefined {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return
  const id = Number(value)
  if (Number.isSafeInteger(id)) return id
}
