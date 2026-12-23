import { apiRequest } from '../api/client'

export type ProposalVisit = {
  attractionId: number
  name: string
  visitDate: string | null
  startTime: string | null
  endTime: string | null
  visitOrder: number
  memo: string | null
  reason: string | null
}

type ProposalPreview = {
  status: 'PENDING_APPROVAL' | 'APPLIED'
  before: ProposalVisit[]
  after: ProposalVisit[]
  operatingInfoWarning?: string | null
}

function proposalPath(planId: number, proposalId: number) {
  return `/api/trips/plans/${planId}/proposals/${proposalId}`
}

export function loadProposal(planId: number, proposalId: number, signal: AbortSignal) {
  return apiRequest<ProposalPreview>(proposalPath(planId, proposalId), { signal })
}

export function approveProposal(planId: number, proposalId: number) {
  return apiRequest<{ operatingInfoWarning?: string | null }>(`${proposalPath(planId, proposalId)}/approval`, { method: 'POST' })
}
