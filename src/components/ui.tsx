import { AlertTriangle, Car, Check, CircleDashed, X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'

import { photoUrl } from '@/data/photos'
import { FINDING_LABEL } from '@/lib/stages'
import { cn, initials } from '@/lib/utils'
import type { Asset, InspectionItem, Technician } from '@/types'

export const vehicleName = (a: Asset | undefined): string => (a ? `${a.year} ${a.make} ${a.model}` : 'Vehicle removed')

export function VehiclePhoto({ asset, className }: { asset: Asset | undefined; className?: string }) {
  const url = photoUrl(asset?.photo)
  if (!url) {
    return (
      <div className={cn('grid place-items-center bg-lane text-soft', className)}>
        <span className="flex flex-col items-center gap-1 text-sm">
          <Car className="size-7" aria-hidden />
          No photo yet
        </span>
      </div>
    )
  }
  return <img src={url} alt={`${asset!.color} ${vehicleName(asset)}`} className={cn('object-cover', className)} draggable={false} />
}

const TONES = {
  now: 'bg-now-soft text-now',
  soon: 'bg-soon-soft text-soon',
  good: 'bg-good-soft text-good',
  plain: 'bg-floor text-ink',
  signal: 'bg-signal-soft text-signal-dark',
} as const

export type Tone = keyof typeof TONES

export function Tag({ tone = 'plain', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-sm font-semibold', TONES[tone], className)}>
      {children}
    </span>
  )
}

export const FINDING_TONE: Record<InspectionItem['status'], Tone> = { ok: 'good', attention: 'soon', fail: 'now', na: 'plain' }
const FINDING_ICON = { ok: Check, attention: AlertTriangle, fail: X, na: CircleDashed }

export function FindingTag({ status }: { status: InspectionItem['status'] }) {
  const Icon = FINDING_ICON[status]
  return (
    <Tag tone={FINDING_TONE[status]}>
      <Icon className="size-4" aria-hidden />
      {FINDING_LABEL[status]}
    </Tag>
  )
}

/** A reading against what the part measures when new, e.g. brake pad thickness. */
export function MeasureBar({ item }: { item: InspectionItem }) {
  const m = item.measure
  if (!m) return null
  const bar = { ok: 'bg-good', attention: 'bg-[#c98a00]', fail: 'bg-now', na: 'bg-edge' }[item.status]
  return (
    <div className="w-full max-w-64">
      <p className="num flex justify-between text-sm">
        <span>{m.label}</span>
        <span>
          <strong className="font-semibold">
            {m.value} {m.unit}
          </strong>
          <span className="text-soft"> of {m.whenNew} new</span>
        </span>
      </p>
      <div className="mt-1 h-2 rounded-full bg-lane">
        <div className={cn('h-2 rounded-full', bar)} style={{ width: `${Math.min(100, (m.value / m.whenNew) * 100)}%` }} />
      </div>
    </div>
  )
}

export function Avatar({ tech, className }: { tech: Technician; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('grid size-7 shrink-0 place-items-center rounded-full text-sm font-semibold text-white', className)}
      style={{ backgroundColor: tech.color }}
    >
      {initials(tech.name)}
    </span>
  )
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="px-5 py-10 text-center">
      <p className="font-head text-lg font-semibold">{title}</p>
      {children && <div className="mx-auto mt-1 max-w-sm text-soft">{children}</div>}
    </div>
  )
}

/** Native dialog: focus stays inside and Escape closes it without extra code. */
export function Modal({
  title,
  onClose,
  children,
  footer,
  wide,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current
    if (el && !el.open) el.showModal()
    return () => el?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onMouseDown={(e) => e.target === ref.current && onClose()}
      className={cn('m-auto max-w-none rounded-lg bg-white p-0 text-ink shadow-2xl', wide ? 'w-[min(100vw-16px,860px)]' : 'w-[min(100vw-24px,560px)]')}
    >
      <div className="flex max-h-[calc(100dvh-32px)] flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-line py-2 pr-2 pl-5">
          <h2 className="text-xl">{title}</h2>
          <button className="btn-quiet w-11 px-0" onClick={onClose} aria-label="Close">
            <X className="size-5" />
          </button>
        </header>
        <div className="overflow-y-auto p-5">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3">{footer}</footer>}
      </div>
    </dialog>
  )
}

export function PageHead({ title, children, note }: { title: string; children?: ReactNode; note?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div>
        <h1 className="text-3xl">{title}</h1>
        {note && <p className="mt-0.5 text-soft">{note}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}
