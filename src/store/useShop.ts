import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

import {
  SHOP,
  buildSeedWorkOrders,
  seedAssets,
  seedCustomers,
  seedParts,
  seedTechnicians,
} from '@/data/seed'
import { approvedLines, moveBlocker, pendingLines } from '@/lib/rules'
import { stageMeta } from '@/lib/stages'
import { at, computeTotals, estimateTotals, money, uid } from '@/lib/utils'
import type {
  Asset,
  Customer,
  CustomerNotification,
  Decision,
  EstimateLine,
  DamagePhoto,
  InspectionItem,
  LaborEntry,
  NotifyChannel,
  Part,
  PartLine,
  PartOrder,
  Priority,
  Stage,
  StockMovement,
  Technician,
  WorkOrder,
} from '@/types'

export interface IntakeDraft {
  customer: { existingId?: string } & Omit<Customer, 'id' | 'createdAt'>
  asset: { existingId?: string } & Omit<Asset, 'id' | 'customerId'>
  workOrder: {
    title: string
    priority: Priority
    promisedAt: string
    reportedIssues: string
    inspectionNotes: string
    itemsLeftWithUnit: string
    fuelLevel: number
    receivedBy: string
    checklist: InspectionItem[]
    photos: DamagePhoto[]
    assignedTechIds: string[]
  }
}

export interface Toast {
  id: string
  kind: 'success' | 'error' | 'info'
  message: string
}

interface ShopState {
  customers: Customer[]
  assets: Asset[]
  technicians: Technician[]
  parts: Part[]
  workOrders: WorkOrder[]
  movements: StockMovement[]
  toasts: Toast[]
  /** Who is using the app: the front desk, or a technician id. */
  viewer: string
  guideOpen: boolean
  /** Calendar day the demo data was made; a new day starts fresh so dates stay believable. */
  seededOn: string

  setViewer: (id: string) => void
  setGuideOpen: (open: boolean) => void

  // ---- toasts
  pushToast: (kind: Toast['kind'], message: string) => void
  dismissToast: (id: string) => void

  // ---- intake
  createWorkOrder: (draft: IntakeDraft) => WorkOrder
  updateWorkOrder: (id: string, patch: Partial<WorkOrder>) => void
  updateAsset: (id: string, patch: Partial<Asset>) => void
  setFinding: (id: string, key: string, patch: Partial<InspectionItem>) => void
  deleteWorkOrder: (id: string) => void

  // ---- board
  /** Refuses moves the job is not ready for and says why. */
  moveStage: (id: string, to: Stage, note?: string) => boolean

  // ---- estimate
  addEstimateLine: (id: string, line: Omit<EstimateLine, 'id' | 'decision'>) => void
  updateEstimateLine: (id: string, lineId: string, patch: Partial<EstimateLine>) => void
  removeEstimateLine: (id: string, lineId: string) => void
  sendEstimate: (id: string) => void
  markEstimateViewed: (id: string) => void
  answerEstimate: (id: string, answers: Record<string, Decision>, via: 'phone page' | 'phone call') => void
  customerReply: (id: string, body: string) => void

  // ---- parts
  returnPartLine: (workOrderId: string, lineId: string) => void
  receiveJobParts: (workOrderId: string) => void
  addPart: (part: Omit<Part, 'id'>) => void
  updatePart: (id: string, patch: Partial<Part>) => void
  restock: (partId: string, quantity: number, note?: string) => void

  // ---- labor & techs
  assignTechnician: (workOrderId: string, techId: string) => void
  unassignTechnician: (workOrderId: string, techId: string) => void
  addLabor: (workOrderId: string, entry: Omit<LaborEntry, 'id'>) => void
  removeLabor: (workOrderId: string, entryId: string) => void
  addTechnician: (tech: Omit<Technician, 'id'>) => void
  updateTechnician: (id: string, patch: Partial<Technician>) => void

  // ---- customers
  updateCustomer: (id: string, patch: Partial<Customer>) => void

  // ---- QC, notifications, invoicing
  recordQualityCheck: (workOrderId: string, passed: boolean, checkedBy: string, notes: string) => void
  sendNotification: (
    workOrderId: string,
    payload: { channel: NotifyChannel; subject: string; body: string },
  ) => void
  issueInvoice: (workOrderId: string) => void
  markInvoicePaid: (workOrderId: string, method: NonNullable<WorkOrder['invoice']>['paymentMethod']) => void

  resetDemoData: () => void
}

function nextNumber(existing: string[], prefix: string, start: number): string {
  const nums = existing
    .map((n) => Number.parseInt(n.replace(`${prefix}-`, ''), 10))
    .filter((n) => Number.isFinite(n))
  const max = nums.length ? Math.max(...nums) : start - 1
  return `${prefix}-${max + 1}`
}

const today = () => new Date().toDateString()

const channelFor = (c: Customer): NotifyChannel => (c.preferredContact === 'email' ? 'email' : 'sms')

function message(c: Customer, subject: string, body: string, extra: Partial<CustomerNotification> = {}): CustomerNotification {
  const channel = channelFor(c)
  return {
    id: uid('note'),
    channel,
    to: channel === 'email' ? c.email : c.phone,
    subject,
    body,
    sentAt: new Date().toISOString(),
    automatic: false,
    ...extra,
  }
}

function initialState() {
  const { workOrders, movements } = buildSeedWorkOrders()
  const parts = seedParts.map((p) => ({ ...p }))

  return {
    customers: seedCustomers.map((c) => ({ ...c })),
    assets: seedAssets.map((a) => ({ ...a })),
    technicians: seedTechnicians.map((t) => ({ ...t })),
    parts,
    workOrders,
    movements,
    toasts: [] as Toast[],
    viewer: 'desk',
    guideOpen: true,
    seededOn: today(),
  }
}

let storageFull = false

export const useShop = create<ShopState>()(
  persist(
    (set, get) => ({
      ...initialState(),

      setViewer: (viewer) => set({ viewer }),
      setGuideOpen: (guideOpen) => set({ guideOpen }),

      pushToast: (kind, message) => {
        const id = uid('toast')
        set((s) => ({ toasts: [...s.toasts.slice(-1), { id, kind, message }] }))
        setTimeout(() => {
          set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }))
        }, 5000)
      },

      dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

      createWorkOrder: (draft) => {
        const now = new Date().toISOString()
        const state = get()

        let customerId = draft.customer.existingId
        let newCustomer: Customer | null = null
        if (!customerId) {
          newCustomer = {
            id: uid('cus'),
            name: draft.customer.name,
            phone: draft.customer.phone,
            email: draft.customer.email,
            address: draft.customer.address,
            preferredContact: draft.customer.preferredContact,
            notes: draft.customer.notes,
            createdAt: now,
          }
          customerId = newCustomer.id
        }

        let assetId = draft.asset.existingId
        let newAsset: Asset | null = null
        if (!assetId) {
          newAsset = {
            id: uid('ast'),
            customerId,
            year: draft.asset.year,
            make: draft.asset.make,
            model: draft.asset.model,
            plate: draft.asset.plate,
            serial: draft.asset.serial,
            color: draft.asset.color,
            mileage: draft.asset.mileage,
            engine: draft.asset.engine,
            notes: draft.asset.notes,
            photo: draft.asset.photo,
          }
          assetId = newAsset.id
        }

        const number = nextNumber(
          state.workOrders.map((w) => w.number),
          'WO',
          1001,
        )
        const customer =
          newCustomer ?? state.customers.find((c) => c.id === customerId) ?? null

        const wo: WorkOrder = {
          id: uid('wo'),
          number,
          customerId,
          assetId,
          stage: 'intake',
          priority: draft.workOrder.priority,
          title: draft.workOrder.title,
          diagnosis: '',
          createdAt: now,
          updatedAt: now,
          promisedAt: draft.workOrder.promisedAt,
          intake: {
            mileage: draft.asset.mileage,
            fuelLevel: draft.workOrder.fuelLevel,
            reportedIssues: draft.workOrder.reportedIssues,
            inspectionNotes: draft.workOrder.inspectionNotes,
            itemsLeftWithUnit: draft.workOrder.itemsLeftWithUnit,
            checklist: draft.workOrder.checklist,
            photos: draft.workOrder.photos,
            receivedBy: draft.workOrder.receivedBy,
            receivedAt: now,
          },
          assignedTechIds: draft.workOrder.assignedTechIds,
          estimatedHours: 0,
          estimate: { status: 'draft', lines: [] },
          laborEntries: [],
          partLines: [],
          partOrders: [],
          history: [
            {
              id: uid('hist'),
              from: null,
              to: 'intake',
              at: now,
              by: draft.workOrder.receivedBy || 'Front desk',
            },
          ],
          notifications: [],
          taxRate: SHOP.taxRate,
          discount: 0,
          shopSuppliesRate: SHOP.shopSuppliesRate,
          portalToken: `td${number.replace('WO-', '')}`,
        }

        if (customer) {
          const meta = stageMeta('intake')
          wo.notifications.push(message(customer, meta.customerHeadline, meta.customerBody, { milestone: 'intake', automatic: true }))
        }

        set((s) => ({
          customers: newCustomer ? [...s.customers, newCustomer] : s.customers,
          assets: newAsset
            ? [...s.assets, newAsset]
            : s.assets.map((a) =>
                a.id === assetId ? { ...a, mileage: draft.asset.mileage } : a,
              ),
          workOrders: [wo, ...s.workOrders],
        }))

        get().pushToast('success', `${wo.number} is on the board. ${customer?.name ?? 'The customer'} got a check-in message.`)
        return wo
      },

      updateWorkOrder: (id, patch) =>
        set((s) => ({
          workOrders: s.workOrders.map((wo) =>
            wo.id === id ? { ...wo, ...patch, updatedAt: new Date().toISOString() } : wo,
          ),
        })),

      updateAsset: (id, patch) =>
        set((s) => ({ assets: s.assets.map((a) => (a.id === id ? { ...a, ...patch } : a)) })),

      setFinding: (id, key, patch) =>
        set((s) => ({
          workOrders: s.workOrders.map((wo) =>
            wo.id === id
              ? {
                  ...wo,
                  intake: {
                    ...wo.intake,
                    checklist: wo.intake.checklist.map((c) => (c.key === key ? { ...c, ...patch } : c)),
                  },
                }
              : wo,
          ),
        })),

      deleteWorkOrder: (id) => {
        // Returning allocated parts keeps inventory honest when a job is voided.
        const wo = get().workOrders.find((w) => w.id === id)
        if (!wo) return
        const now = new Date().toISOString()
        const returns: StockMovement[] = wo.partLines.map((line) => ({
          id: uid('mv'),
          partId: line.partId,
          delta: line.quantity,
          reason: 'return',
          workOrderId: wo.id,
          at: now,
          note: `Returned, ${wo.number} was cancelled`,
        }))
        set((s) => ({
          workOrders: s.workOrders.filter((w) => w.id !== id),
          parts: s.parts.map((p) => {
            const back = wo.partLines
              .filter((l) => l.partId === p.id)
              .reduce((sum, l) => sum + l.quantity, 0)
            return back ? { ...p, quantityOnHand: p.quantityOnHand + back } : p
          }),
          movements: [...returns, ...s.movements],
        }))
        get().pushToast('info', `${wo.number} cancelled.${returns.length ? ' Its parts are back in stock.' : ''}`)
      },

      moveStage: (id, to, note) => {
        const wo = get().workOrders.find((w) => w.id === id)
        if (!wo || wo.stage === to) return false
        const blocker = moveBlocker(wo, to)
        if (blocker) {
          get().pushToast('error', blocker)
          return false
        }
        const customer = get().customers.find((c) => c.id === wo.customerId)
        const now = new Date().toISOString()
        const meta = stageMeta(to)
        const goingBack = to === 'in_progress' && wo.stage === 'quality_check'
        const tell = meta.milestone && !goingBack && customer
        const viewer = get().technicians.find((t) => t.id === get().viewer)

        set((s) => ({
          workOrders: s.workOrders.map((w) =>
            w.id === id
              ? {
                  ...w,
                  stage: to,
                  updatedAt: now,
                  closedAt: to === 'closed' ? now : w.closedAt,
                  history: [
                    ...w.history,
                    { id: uid('hist'), from: w.stage, to, at: now, note, by: viewer?.name ?? SHOP.advisor },
                  ],
                  notifications: tell
                    ? [...w.notifications, message(customer, meta.customerHeadline, meta.customerBody, { milestone: to, automatic: true })]
                    : w.notifications,
                }
              : w,
          ),
        }))
        get().pushToast('success', `${wo.number} moved to ${meta.label}.${tell ? ` ${customer.name.split(' ')[0]} got a message.` : ''}`)
        return true
      },

      addEstimateLine: (id, line) =>
        set((s) => ({
          workOrders: s.workOrders.map((w) =>
            w.id === id
              ? {
                  ...w,
                  // New work on an answered estimate needs a fresh yes from the customer.
                  estimate: {
                    ...w.estimate,
                    status: 'draft',
                    lines: [...w.estimate.lines, { ...line, id: uid('line'), decision: 'pending' }],
                  },
                }
              : w,
          ),
        })),

      updateEstimateLine: (id, lineId, patch) =>
        set((s) => ({
          workOrders: s.workOrders.map((w) =>
            w.id === id
              ? {
                  ...w,
                  estimate: { ...w.estimate, lines: w.estimate.lines.map((l) => (l.id === lineId ? { ...l, ...patch } : l)) },
                }
              : w,
          ),
        })),

      removeEstimateLine: (id, lineId) =>
        set((s) => ({
          workOrders: s.workOrders.map((w) => {
            if (w.id !== id) return w
            const lines = w.estimate.lines.filter((l) => l.id !== lineId)
            const settled = lines.length > 0 && lines.every((l) => l.decision !== 'pending')
            return { ...w, estimate: { ...w.estimate, lines, status: settled ? 'answered' : w.estimate.status } }
          }),
        })),

      sendEstimate: (id) => {
        const wo = get().workOrders.find((w) => w.id === id)
        const customer = get().customers.find((c) => c.id === wo?.customerId)
        const asset = get().assets.find((a) => a.id === wo?.assetId)
        if (!wo || !customer || !asset) return
        const lines = pendingLines(wo)
        if (!lines.length) {
          get().pushToast('error', 'Add at least one job to the estimate first.')
          return
        }
        if (wo.stage === 'intake') get().moveStage(id, 'diagnosis')
        const total = money(estimateTotals(lines, wo).total)
        const body = `Hi ${customer.name.split(' ')[0]}, your estimate for the ${asset.make} is ready: ${total}. Open it to choose what you want done.`
        set((s) => ({
          workOrders: s.workOrders.map((w) =>
            w.id === id
              ? {
                  ...w,
                  estimate: { ...w.estimate, status: 'sent', sentAt: new Date().toISOString(), viewedAt: undefined },
                  notifications: [...w.notifications, message(customer, `${asset.make} ${asset.model}`, body)],
                }
              : w,
          ),
        }))
        get().pushToast('success', `Estimate for ${total} sent to ${customer.name}.`)
      },

      markEstimateViewed: (id) =>
        set((s) => ({
          workOrders: s.workOrders.map((w) =>
            w.id === id && w.estimate.status === 'sent' && !w.estimate.viewedAt
              ? { ...w, estimate: { ...w.estimate, viewedAt: new Date().toISOString() } }
              : w,
          ),
        })),

      /**
       * The customer's answer drives everything downstream: approved labor is
       * booked at the quoted price, parts leave the shelf, anything short is
       * ordered, and the job moves to the right column.
       */
      answerEstimate: (id, answers, via) => {
        const state = get()
        const wo = state.workOrders.find((w) => w.id === id)
        const customer = state.customers.find((c) => c.id === wo?.customerId)
        if (!wo || !customer || wo.estimate.status !== 'sent') return
        const now = new Date().toISOString()

        const lines = wo.estimate.lines.map((l): EstimateLine => {
          const answer = answers[l.id]
          return l.decision === 'pending' && answer && answer !== 'pending' ? { ...l, decision: answer, decidedAt: now } : l
        })
        if (lines.some((l) => l.decision === 'pending')) {
          get().pushToast('error', 'Choose yes or no for every job first.')
          return
        }
        const fresh = lines.filter((l) => l.decision === 'approved' && l.decidedAt === now)

        const onHand = new Map(state.parts.map((p) => [p.id, p.quantityOnHand]))
        const partLines: PartLine[] = []
        const partOrders: PartOrder[] = []
        const moves: StockMovement[] = []
        for (const line of fresh) {
          for (const need of line.parts) {
            const part = state.parts.find((p) => p.id === need.partId)
            if (!part) continue
            const base = {
              partId: part.id,
              sku: part.sku,
              name: part.name,
              quantity: need.quantity,
              unitPrice: need.unitPrice,
              unitCost: part.unitCost,
            }
            const stock = onHand.get(part.id) ?? 0
            if (stock < need.quantity) {
              partOrders.push({ id: uid('po'), ...base, orderedAt: now, expectedAt: at(1, 11) })
              continue
            }
            onHand.set(part.id, stock - need.quantity)
            partLines.push({ id: uid('pl'), ...base, allocatedAt: now })
            moves.push({
              id: uid('mv'), partId: part.id, delta: -need.quantity, reason: 'allocation', workOrderId: id, at: now, note: `Used on ${wo.number}`,
            })
          }
        }

        const labor: LaborEntry[] = fresh.map((l) => ({
          id: uid('lb'),
          technicianId: wo.assignedTechIds[0] ?? '',
          description: l.title,
          hours: l.laborHours,
          rate: l.laborRate,
          date: now,
          billable: true,
          estimateLineId: l.id,
        }))

        const said = fresh.length
          ? `Approved: ${fresh.map((l) => l.title.toLowerCase()).join('; ')}.`
          : 'No thanks, not this time.'

        set((s) => ({
          parts: s.parts.map((p) => ({ ...p, quantityOnHand: onHand.get(p.id) ?? p.quantityOnHand })),
          movements: [...moves, ...s.movements],
          workOrders: s.workOrders.map((w) =>
            w.id === id
              ? {
                  ...w,
                  updatedAt: now,
                  estimate: { ...w.estimate, lines, status: 'answered', answeredAt: now, answeredVia: via },
                  laborEntries: [...w.laborEntries, ...labor],
                  estimatedHours: lines.filter((l) => l.decision === 'approved').reduce((sum, l) => sum + l.laborHours, 0),
                  partLines: [...w.partLines, ...partLines],
                  partOrders: [...w.partOrders, ...partOrders],
                  notifications:
                    via === 'phone page'
                      ? [...w.notifications, message(customer, 'Estimate answer', said, { direction: 'in' })]
                      : w.notifications,
                }
              : w,
          ),
        }))

        const used = moves.reduce((n, m) => n - m.delta, 0)
        if (used) get().pushToast('info', `${used} ${used === 1 ? 'part' : 'parts'} taken from stock for ${wo.number}.`)
        const after = get().workOrders.find((w) => w.id === id)!
        if (after.partOrders.length) get().moveStage(id, 'waiting_parts')
        else if (approvedLines(after).length) get().moveStage(id, 'in_progress')
        else get().moveStage(id, 'ready_pickup', 'Customer declined the work')
      },

      customerReply: (id, body) => {
        const wo = get().workOrders.find((w) => w.id === id)
        const customer = get().customers.find((c) => c.id === wo?.customerId)
        if (!wo || !customer) return
        set((s) => ({
          workOrders: s.workOrders.map((w) =>
            w.id === id ? { ...w, notifications: [...w.notifications, message(customer, 'Reply', body, { direction: 'in' })] } : w,
          ),
        }))
      },

      returnPartLine: (workOrderId, lineId) => {
        const wo = get().workOrders.find((w) => w.id === workOrderId)
        const line = wo?.partLines.find((l) => l.id === lineId)
        if (!wo || !line) return
        const now = new Date().toISOString()
        set((s) => ({
          parts: s.parts.map((p) =>
            p.id === line.partId ? { ...p, quantityOnHand: p.quantityOnHand + line.quantity } : p,
          ),
          workOrders: s.workOrders.map((w) =>
            w.id === workOrderId
              ? { ...w, partLines: w.partLines.filter((l) => l.id !== lineId), updatedAt: now }
              : w,
          ),
          movements: [
            {
              id: uid('mv'),
              partId: line.partId,
              delta: line.quantity,
              reason: 'return' as const,
              workOrderId,
              at: now,
              note: `Returned from ${wo.number}`,
            },
            ...s.movements,
          ],
        }))
        get().pushToast('info', `${line.name} returned to stock and taken off the bill.`)
      },

      addPart: (part) => {
        const newPart: Part = { ...part, id: uid('part') }
        set((s) => ({ parts: [newPart, ...s.parts] }))
        get().pushToast('success', `${newPart.name} added to parts.`)
      },

      updatePart: (id, patch) =>
        set((s) => ({ parts: s.parts.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),

      restock: (partId, quantity, note) => {
        if (quantity <= 0) return
        const now = new Date().toISOString()
        set((s) => ({
          parts: s.parts.map((p) =>
            p.id === partId ? { ...p, quantityOnHand: p.quantityOnHand + quantity } : p,
          ),
          movements: [
            {
              id: uid('mv'),
              partId,
              delta: quantity,
              reason: 'restock' as const,
              at: now,
              note: note ?? 'Stock received',
            },
            ...s.movements,
          ],
        }))
        const part = get().parts.find((p) => p.id === partId)
        get().pushToast('success', `${quantity} × ${part?.name} added to stock.`)

        // Jobs that were waiting get first pick, oldest order first.
        const waiting = get()
          .workOrders.flatMap((w) => w.partOrders.map((o) => ({ wo: w, order: o })))
          .filter((x) => x.order.partId === partId)
          .sort((a, b) => a.order.orderedAt.localeCompare(b.order.orderedAt))
        for (const { wo, order } of waiting) {
          const stock = get().parts.find((p) => p.id === partId)?.quantityOnHand ?? 0
          if (stock < order.quantity) continue
          const { orderedAt: _o, expectedAt: _e, ...line } = order
          set((s) => ({
            parts: s.parts.map((p) => (p.id === partId ? { ...p, quantityOnHand: p.quantityOnHand - order.quantity } : p)),
            movements: [
              {
                id: uid('mv'), partId, delta: -order.quantity, reason: 'allocation' as const, workOrderId: wo.id, at: now, note: `Used on ${wo.number}`,
              },
              ...s.movements,
            ],
            workOrders: s.workOrders.map((w) =>
              w.id === wo.id
                ? {
                    ...w,
                    partOrders: w.partOrders.filter((o) => o.id !== order.id),
                    partLines: [...w.partLines, { ...line, allocatedAt: now }],
                  }
                : w,
            ),
          }))
          const after = get().workOrders.find((w) => w.id === wo.id)
          if (after && !after.partOrders.length && after.stage === 'waiting_parts') {
            get().moveStage(wo.id, 'in_progress', 'Parts arrived')
          }
        }
      },

      receiveJobParts: (workOrderId) => {
        const wo = get().workOrders.find((w) => w.id === workOrderId)
        for (const order of wo?.partOrders ?? []) get().restock(order.partId, order.quantity, `Delivered for ${wo!.number}`)
      },

      assignTechnician: (workOrderId, techId) =>
        set((s) => ({
          workOrders: s.workOrders.map((w) =>
            w.id === workOrderId && !w.assignedTechIds.includes(techId)
              ? {
                  ...w,
                  assignedTechIds: [...w.assignedTechIds, techId],
                  // Work booked before anyone was assigned goes to the first person on the job.
                  laborEntries: w.laborEntries.map((l) => (l.technicianId ? l : { ...l, technicianId: techId })),
                  updatedAt: new Date().toISOString(),
                }
              : w,
          ),
        })),

      unassignTechnician: (workOrderId, techId) =>
        set((s) => ({
          workOrders: s.workOrders.map((w) =>
            w.id === workOrderId
              ? {
                  ...w,
                  assignedTechIds: w.assignedTechIds.filter((t) => t !== techId),
                  updatedAt: new Date().toISOString(),
                }
              : w,
          ),
        })),

      addLabor: (workOrderId, entry) => {
        set((s) => ({
          workOrders: s.workOrders.map((w) =>
            w.id === workOrderId
              ? {
                  ...w,
                  laborEntries: [...w.laborEntries, { ...entry, id: uid('lb') }],
                  assignedTechIds: w.assignedTechIds.includes(entry.technicianId)
                    ? w.assignedTechIds
                    : [...w.assignedTechIds, entry.technicianId],
                  updatedAt: new Date().toISOString(),
                }
              : w,
          ),
        }))
        get().pushToast('success', 'Time logged.')
      },

      removeLabor: (workOrderId, entryId) =>
        set((s) => ({
          workOrders: s.workOrders.map((w) =>
            w.id === workOrderId
              ? {
                  ...w,
                  laborEntries: w.laborEntries.filter((l) => l.id !== entryId),
                  updatedAt: new Date().toISOString(),
                }
              : w,
          ),
        })),

      addTechnician: (tech) => {
        set((s) => ({ technicians: [...s.technicians, { ...tech, id: uid('tech') }] }))
        get().pushToast('success', `${tech.name} added to the team.`)
      },

      updateTechnician: (id, patch) =>
        set((s) => ({
          technicians: s.technicians.map((t) => (t.id === id ? { ...t, ...patch } : t)),
        })),

      updateCustomer: (id, patch) =>
        set((s) => ({ customers: s.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),

      recordQualityCheck: (workOrderId, passed, checkedBy, notes) => {
        set((s) => ({
          workOrders: s.workOrders.map((w) =>
            w.id === workOrderId
              ? {
                  ...w,
                  qualityCheck: {
                    passed,
                    checkedBy,
                    notes,
                    checkedAt: new Date().toISOString(),
                  },
                  updatedAt: new Date().toISOString(),
                }
              : w,
          ),
        }))
        if (!passed) {
          get().moveStage(workOrderId, 'in_progress', notes || 'Sent back by the final check')
          return
        }
        if (get().moveStage(workOrderId, 'ready_pickup', notes)) get().issueInvoice(workOrderId)
      },

      sendNotification: (workOrderId, payload) => {
        const wo = get().workOrders.find((w) => w.id === workOrderId)
        const customer = get().customers.find((c) => c.id === wo?.customerId)
        if (!wo || !customer) return
        const note = message(customer, payload.subject, payload.body, {
          channel: payload.channel,
          to: payload.channel === 'email' ? customer.email : customer.phone,
        })
        set((s) => ({
          workOrders: s.workOrders.map((w) =>
            w.id === workOrderId ? { ...w, notifications: [...w.notifications, note] } : w,
          ),
        }))
        get().pushToast('success', `${payload.channel === 'email' ? 'Email' : 'Text'} sent to ${customer.name}.`)
      },

      issueInvoice: (workOrderId) => {
        const state = get()
        const wo = state.workOrders.find((w) => w.id === workOrderId)
        if (!wo) return
        const number =
          wo.invoice?.number ??
          nextNumber(
            state.workOrders.map((w) => w.invoice?.number ?? '').filter(Boolean),
            'INV',
            2001,
          )
        set((s) => ({
          workOrders: s.workOrders.map((w) =>
            w.id === workOrderId
              ? {
                  ...w,
                  invoice: {
                    number,
                    issuedAt: new Date().toISOString(),
                    status: 'sent',
                    amountPaid: 0,
                  },
                  updatedAt: new Date().toISOString(),
                }
              : w,
          ),
        }))
        const customer = state.customers.find((c) => c.id === wo.customerId)
        if (customer) {
          const total = money(computeTotals(wo).total)
          get().sendNotification(workOrderId, {
            channel: channelFor(customer),
            subject: `Invoice ${number}`,
            body: `Your invoice ${number} is ready: ${total}. You can pay from your phone or at the front desk.`,
          })
        }
      },

      markInvoicePaid: (workOrderId, method) => {
        const state = get()
        const wo = state.workOrders.find((w) => w.id === workOrderId)
        if (!wo?.invoice || wo.invoice.status === 'paid') return
        const totals = computeTotals(wo)
        set((s) => ({
          workOrders: s.workOrders.map((w) =>
            w.id === workOrderId && w.invoice
              ? {
                  ...w,
                  invoice: {
                    ...w.invoice,
                    status: 'paid',
                    paidAt: new Date().toISOString(),
                    paymentMethod: method,
                    amountPaid: totals.total,
                  },
                  updatedAt: new Date().toISOString(),
                }
              : w,
          ),
        }))
        get().pushToast('success', `Invoice ${wo.invoice.number} is paid: ${money(totals.total)}.`)
      },

      resetDemoData: () => {
        set({ ...initialState() })
        get().pushToast('info', 'The demo is back to its starting point.')
      },
    }),
    {
      name: 'demo-auto-repair-shop',
      version: 1,
      storage: createJSONStorage(() => ({
        getItem: (key) => localStorage.getItem(key),
        removeItem: (key) => localStorage.removeItem(key),
        setItem: (key, value) => {
          try {
            localStorage.setItem(key, value)
            storageFull = false
          } catch {
            // Too many photos. Keep working in memory and say so once.
            if (storageFull) return
            storageFull = true
            setTimeout(() => useShop.getState().pushToast('error', 'This browser is out of space, so new changes last until you close the page. Reset the demo to clear old photos.'))
          }
        },
      })),
      partialize: (s) => ({
        customers: s.customers,
        assets: s.assets,
        technicians: s.technicians,
        parts: s.parts,
        workOrders: s.workOrders,
        movements: s.movements,
        viewer: s.viewer,
        guideOpen: s.guideOpen,
        seededOn: s.seededOn,
      }),
      merge: (saved, fresh) => {
        const old = saved as Partial<ShopState> | undefined
        return old?.seededOn === fresh.seededOn ? { ...fresh, ...old } : fresh
      },
    },
  ),
)

// Keep the shop and a customer page opened in another tab in step.
window.addEventListener('storage', (e) => {
  if (e.key === 'demo-auto-repair-shop') void useShop.persist.rehydrate()
})

// ---- Selectors --------------------------------------------------------

export function useCustomer(id: string | undefined) {
  return useShop((s) => s.customers.find((c) => c.id === id))
}

export function useAsset(id: string | undefined) {
  return useShop((s) => s.assets.find((a) => a.id === id))
}

export function useWorkOrder(id: string | undefined) {
  return useShop((s) => s.workOrders.find((w) => w.id === id))
}
