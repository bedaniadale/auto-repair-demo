/** Domain model for the service-shop work order system. */

export type Stage =
  | 'intake'
  | 'diagnosis'
  | 'waiting_parts'
  | 'in_progress'
  | 'quality_check'
  | 'ready_pickup'
  | 'closed'

export type Priority = 'low' | 'normal' | 'high' | 'urgent'

export interface Customer {
  id: string
  name: string
  phone: string
  email: string
  address?: string
  preferredContact: 'sms' | 'email' | 'phone'
  notes?: string
  createdAt: string
}

export interface Asset {
  id: string
  customerId: string
  year: string
  make: string
  model: string
  plate?: string
  /** VIN. */
  serial: string
  color?: string
  mileage: number
  engine?: string
  notes?: string
  /** Bundled photo key, or a data URL taken at check-in. */
  photo?: string
}

export interface DamagePhoto {
  id: string
  /** Downscaled JPEG data URL. */
  dataUrl: string
  caption: string
  addedAt: string
}

export interface InspectionItem {
  key: string
  label: string
  /** `na` means nobody has looked at it yet. */
  status: 'ok' | 'attention' | 'fail' | 'na'
  note?: string
  /** Photo the technician attached, as a data URL. */
  photo?: string
  /** A reading that explains the finding, such as brake pad thickness. */
  measure?: { label: string; value: number; whenNew: number; unit: string }
}

export interface Intake {
  mileage: number
  fuelLevel: number
  reportedIssues: string
  inspectionNotes: string
  itemsLeftWithUnit: string
  checklist: InspectionItem[]
  photos: DamagePhoto[]
  receivedBy: string
  receivedAt: string
}

export interface LaborEntry {
  id: string
  technicianId: string
  description: string
  hours: number
  /** Snapshot of the tech's billable rate at time of entry. */
  rate: number
  date: string
  billable: boolean
  /** Set when the entry came from an approved estimate line. */
  estimateLineId?: string
}

export interface PartLine {
  id: string
  partId: string
  sku: string
  name: string
  quantity: number
  unitPrice: number
  unitCost: number
  allocatedAt: string
}

/** An approved part that was not on the shelf when the customer said yes. */
export interface PartOrder {
  id: string
  partId: string
  sku: string
  name: string
  quantity: number
  unitPrice: number
  unitCost: number
  orderedAt: string
  expectedAt: string
}

export type Decision = 'pending' | 'approved' | 'declined'

export interface EstimatePart {
  partId: string
  quantity: number
  /** Price quoted to the customer; later catalog changes do not touch it. */
  unitPrice: number
}

/** One job on the estimate: the customer approves or declines each separately. */
export interface EstimateLine {
  id: string
  title: string
  /** Plain-language reason, shown to the customer. */
  why: string
  /** Inspection finding this came from. */
  findingKey?: string
  severity: 'now' | 'soon' | 'routine'
  laborHours: number
  /** Hourly rate quoted, snapshotted when the line is written. */
  laborRate: number
  parts: EstimatePart[]
  decision: Decision
  decidedAt?: string
  /** Ticked by the technician once the work is done. */
  done?: boolean
}

export interface Estimate {
  status: 'draft' | 'sent' | 'answered'
  lines: EstimateLine[]
  sentAt?: string
  viewedAt?: string
  answeredAt?: string
  answeredVia?: 'phone page' | 'phone call'
}

export interface StageEvent {
  id: string
  from: Stage | null
  to: Stage
  at: string
  note?: string
  by: string
}

export type NotifyChannel = 'sms' | 'email' | 'portal'

export interface CustomerNotification {
  id: string
  channel: NotifyChannel
  to: string
  subject: string
  body: string
  sentAt: string
  /** Stage that triggered the alert, when automatic. */
  milestone?: Stage
  automatic: boolean
  /** Customer replies come in; everything else goes out. */
  direction?: 'in' | 'out'
}

export interface QualityCheck {
  passed: boolean
  checkedBy: string
  checkedAt: string
  notes: string
}

export type InvoiceStatus = 'draft' | 'sent' | 'paid'

export interface Invoice {
  number: string
  issuedAt: string
  status: InvoiceStatus
  paidAt?: string
  paymentMethod?: 'cash' | 'card' | 'transfer' | 'check'
  amountPaid: number
}

export interface WorkOrder {
  id: string
  number: string
  customerId: string
  assetId: string
  stage: Stage
  priority: Priority
  title: string
  diagnosis: string
  createdAt: string
  updatedAt: string
  promisedAt: string
  closedAt?: string
  intake: Intake
  assignedTechIds: string[]
  estimatedHours: number
  estimate: Estimate
  laborEntries: LaborEntry[]
  partLines: PartLine[]
  partOrders: PartOrder[]
  history: StageEvent[]
  notifications: CustomerNotification[]
  qualityCheck?: QualityCheck
  taxRate: number
  discount: number
  shopSuppliesRate: number
  invoice?: Invoice
  /** Public token used by the customer status portal. */
  portalToken: string
}

export interface Technician {
  id: string
  name: string
  specialty: string
  /** Billable labor rate charged to the customer, per hour. */
  hourlyRate: number
  /** Weekly scheduled capacity, used for load charts. */
  weeklyCapacity: number
  active: boolean
  color: string
}

export interface Part {
  id: string
  sku: string
  name: string
  category: string
  supplier: string
  location: string
  quantityOnHand: number
  reorderPoint: number
  unitCost: number
  unitPrice: number
}

export interface StockMovement {
  id: string
  partId: string
  /** Negative for allocation to a job, positive for restock/return. */
  delta: number
  reason: 'allocation' | 'return' | 'restock' | 'adjustment'
  workOrderId?: string
  at: string
  note?: string
}

export interface Totals {
  partsTotal: number
  partsCost: number
  laborTotal: number
  laborHours: number
  shopSupplies: number
  subtotal: number
  discountAmount: number
  taxAmount: number
  total: number
  grossProfit: number
}
