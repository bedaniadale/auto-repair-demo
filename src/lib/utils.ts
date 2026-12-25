import type { EstimateLine, Totals, WorkOrder } from '@/types'

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}

let idCounter = 0
export function uid(prefix = 'id'): string {
  idCounter += 1
  return `${prefix}_${Date.now().toString(36)}_${idCounter.toString(36)}${Math.random()
    .toString(36)
    .slice(2, 7)}`
}

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})

export function money(value: number): string {
  return currency.format(Number.isFinite(value) ? value : 0)
}

export function hours(value: number): string {
  const n = Math.round(value * 100) / 100
  return `${n} ${n === 1 ? 'hr' : 'hrs'}`
}

export function numberFmt(value: number): string {
  return new Intl.NumberFormat('en-US').format(value)
}

export function formatDate(iso: string | undefined): string {
  if (!iso) return 'Not set'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'Not set'
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export function formatDateTime(iso: string | undefined): string {
  if (!iso) return 'Not set'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'Not set'
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function relativeTime(iso: string | undefined): string {
  if (!iso) return 'Not set'
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return 'Not set'
  const diff = Date.now() - then
  const abs = Math.abs(diff)
  const minute = 60_000
  const hour = 60 * minute
  const day = 24 * hour
  const fmt = (n: number, unit: string) =>
    diff >= 0 ? `${n}${unit} ago` : `in ${n}${unit}`
  if (abs < minute) return 'just now'
  if (abs < hour) return fmt(Math.round(abs / minute), 'm')
  if (abs < day) return fmt(Math.round(abs / hour), 'h')
  return fmt(Math.round(abs / day), 'd')
}

const time = (d: Date) => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

/** Whole calendar days from today: 0 today, 1 tomorrow, -1 yesterday. */
export function dayDiff(iso: string): number {
  const a = new Date(iso)
  const b = new Date()
  a.setHours(0, 0, 0, 0)
  b.setHours(0, 0, 0, 0)
  return Math.round((a.getTime() - b.getTime()) / 86_400_000)
}

/** "Today 4:30 PM", "Tomorrow 10:00 AM", then weekday, then date. */
export function whenLabel(iso: string | undefined): string {
  if (!iso) return 'Not set'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'Not set'
  const n = dayDiff(iso)
  const day =
    n === 0
      ? 'Today'
      : n === 1
        ? 'Tomorrow'
        : n === -1
          ? 'Yesterday'
          : n > 1 && n < 7
            ? d.toLocaleDateString('en-US', { weekday: 'short' })
            : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  return `${day} ${time(d)}`
}

/** The same label for use mid-sentence: "today 4:30 PM". */
export const whenInline = (iso: string | undefined): string => whenLabel(iso).replace(/^(Today|Tomorrow|Yesterday|Not)/, (w) => w.toLowerCase())

/** Value for an <input type="datetime-local">, in local time. */
export function toLocalInput(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('')
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

interface PartAmount {
  quantity: number
  unitPrice: number
  unitCost?: number
}

interface LaborAmount {
  hours: number
  rate: number
  billable: boolean
}

type Rates = Pick<WorkOrder, 'taxRate' | 'discount' | 'shopSuppliesRate'>

/**
 * One set of money rules for estimates and invoices, so an approved estimate
 * and its invoice always agree. Shop supplies is a share of labor, capped at $50.
 */
export function totalsFor(parts: PartAmount[], labor: LaborAmount[], rates: Rates): Totals {
  const partsTotal = parts.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0)
  const partsCost = parts.reduce((sum, l) => sum + (l.unitCost ?? 0) * l.quantity, 0)
  const laborTotal = labor.filter((l) => l.billable).reduce((sum, l) => sum + l.hours * l.rate, 0)
  const laborHours = labor.reduce((sum, l) => sum + l.hours, 0)

  const shopSupplies = Math.min(round2(laborTotal * (rates.shopSuppliesRate / 100)), 50)
  const subtotal = partsTotal + laborTotal + shopSupplies
  const discountAmount = round2(subtotal * (rates.discount / 100))
  const taxable = subtotal - discountAmount
  const taxAmount = round2(taxable * (rates.taxRate / 100))

  return {
    partsTotal: round2(partsTotal),
    partsCost: round2(partsCost),
    laborTotal: round2(laborTotal),
    laborHours: round2(laborHours),
    shopSupplies,
    subtotal: round2(subtotal),
    discountAmount,
    taxAmount,
    total: round2(taxable + taxAmount),
    grossProfit: round2(partsTotal - partsCost + laborTotal),
  }
}

/** What the customer owes: fitted parts, approved parts still on order, and labor. */
export function computeTotals(wo: WorkOrder): Totals {
  return totalsFor([...wo.partLines, ...wo.partOrders], wo.laborEntries, wo)
}

/** Price a set of estimate lines with the same rules as the invoice. */
export function estimateTotals(lines: EstimateLine[], rates: Rates): Totals {
  return totalsFor(
    lines.flatMap((l) => l.parts),
    lines.map((l) => ({ hours: l.laborHours, rate: l.laborRate, billable: true })),
    rates,
  )
}

/** Parts and labor for one line, before supplies and tax. */
export function linePrice(line: EstimateLine): number {
  return round2(
    line.laborHours * line.laborRate + line.parts.reduce((s, p) => s + p.unitPrice * p.quantity, 0),
  )
}

/** The figure to show for a job: billed work once there is any, otherwise the open estimate. */
export function jobTotal(wo: WorkOrder): number {
  const billed = computeTotals(wo).total
  return billed > 0 ? billed : estimateTotals(wo.estimate.lines.filter((l) => l.decision !== 'declined'), wo).total
}

/** Downscale an image file to a data URL small enough for localStorage. */
export function fileToDownscaledDataUrl(file: File, maxEdge = 900, quality = 0.7): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error(`Could not read ${file.name}`))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error(`Could not decode ${file.name}`))
      img.onload = () => {
        const scale = Math.min(1, maxEdge / Math.max(img.width, img.height))
        const w = Math.max(1, Math.round(img.width * scale))
        const h = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('Canvas is unavailable in this browser'))
          return
        }
        ctx.drawImage(img, 0, 0, w, h)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

export function daysAgo(n: number): string {
  return new Date(Date.now() - n * 86_400_000).toISOString()
}

/**
 * A promise time `days` working from today. Late in the day "today" would
 * already have passed, so the whole demo schedule rolls to the next morning.
 */
export function at(days: number, hour: number, minute = 0): string {
  const now = new Date()
  const d = new Date(now)
  d.setDate(d.getDate() + days + (now.getHours() >= 14 ? 1 : 0))
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

export function hoursAgo(n: number): string {
  return new Date(Date.now() - n * 3_600_000).toISOString()
}
