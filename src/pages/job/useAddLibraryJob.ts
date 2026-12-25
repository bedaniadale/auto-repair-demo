import { SHOP } from '@/data/seed'
import type { LibraryJob } from '@/data/jobLibrary'
import { useShop } from '@/store/useShop'
import type { WorkOrder } from '@/types'

/** Adds a ready-made job at today's part prices and the lead technician's rate. */
export function useAddLibraryJob(wo: WorkOrder) {
  const parts = useShop((s) => s.parts)
  const lead = useShop((s) => s.technicians.find((t) => t.id === wo.assignedTechIds[0]))
  const add = useShop((s) => s.addEstimateLine)
  const toast = useShop((s) => s.pushToast)
  return (job: LibraryJob) => {
    add(wo.id, {
      title: job.title,
      why: job.why,
      findingKey: job.findingKey,
      severity: job.severity,
      laborHours: job.laborHours,
      laborRate: lead?.hourlyRate ?? SHOP.laborRateDefault,
      parts: job.parts.map((p) => ({ ...p, unitPrice: parts.find((x) => x.id === p.partId)?.unitPrice ?? 0 })),
    })
    toast('success', `${job.title} added to the estimate.`)
  }
}
