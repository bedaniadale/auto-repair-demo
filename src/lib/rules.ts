import { stageIndex } from '@/lib/stages'
import { computeTotals } from '@/lib/utils'
import type { EstimateLine, Stage, WorkOrder } from '@/types'

export const approvedLines = (wo: WorkOrder): EstimateLine[] => wo.estimate.lines.filter((l) => l.decision === 'approved')
export const pendingLines = (wo: WorkOrder): EstimateLine[] => wo.estimate.lines.filter((l) => l.decision === 'pending')

/** Nothing to charge for: the customer said no to everything. */
export const nothingToDo = (wo: WorkOrder): boolean => wo.estimate.status === 'answered' && approvedLines(wo).length === 0

/** Why a job cannot move to a stage yet, in words the front desk can act on. Null means it can. */
export function moveBlocker(wo: WorkOrder, to: Stage): string | null {
  if (wo.stage === 'closed') return 'This vehicle has already been picked up.'
  const approved = approvedLines(wo)

  switch (to) {
    case 'intake':
    case 'diagnosis':
      return approved.length ? 'The customer has already approved work on this job.' : null
    case 'waiting_parts':
      return wo.partOrders.length ? null : 'No parts are on order for this job.'
    case 'in_progress':
      if (!approved.length) return 'The customer has not approved any work yet.'
      if (wo.partOrders.length) return `Still waiting for ${wo.partOrders[0]!.name.toLowerCase()}.`
      return wo.invoice ? 'The invoice has already gone out.' : null
    case 'quality_check': {
      if (!approved.length) return 'The customer has not approved any work yet.'
      if (wo.partOrders.length) return `Still waiting for ${wo.partOrders[0]!.name.toLowerCase()}.`
      if (pendingLines(wo).length) return 'There is new work the customer has not answered yet.'
      const left = approved.filter((l) => !l.done).length
      if (left) return `Tick off the approved work first. ${left} ${left === 1 ? 'job' : 'jobs'} left.`
      return wo.invoice ? 'The invoice has already gone out.' : null
    }
    case 'ready_pickup':
      return nothingToDo(wo) || wo.qualityCheck?.passed ? null : 'It needs to pass the final check first.'
    case 'closed':
      if (stageIndex(wo.stage) < stageIndex('ready_pickup')) return 'It is not ready for pickup yet.'
      if (computeTotals(wo).total === 0) return null
      return wo.invoice?.status === 'paid' ? null : 'The invoice has not been paid yet.'
  }
}
