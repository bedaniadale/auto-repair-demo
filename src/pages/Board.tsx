import { Clock, Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { Avatar, Empty, Tag, VehiclePhoto, vehicleName, type Tone } from '@/components/ui'
import { approvedLines, pendingLines } from '@/lib/rules'
import { BOARD_STAGES, PRIORITY_RANK, STAGES } from '@/lib/stages'
import { cn, dayDiff, jobTotal, money, whenLabel } from '@/lib/utils'
import { useShop } from '@/store/useShop'
import type { Stage, WorkOrder } from '@/types'

/** The one thing worth knowing about this job at a glance. */
function status(wo: WorkOrder): { text: string; tone: Tone } {
  const { estimate } = wo
  switch (wo.stage) {
    case 'intake':
      return wo.assignedTechIds.length ? { text: 'Ready to inspect', tone: 'plain' } : { text: 'Needs a technician', tone: 'signal' }
    case 'diagnosis':
      if (estimate.status === 'sent')
        return estimate.viewedAt ? { text: 'Estimate seen', tone: 'soon' } : { text: 'Estimate sent', tone: 'soon' }
      return estimate.lines.length ? { text: 'Ready to send', tone: 'signal' } : { text: 'Needs an estimate', tone: 'signal' }
    case 'waiting_parts':
      return { text: `${wo.partOrders.length} on order`, tone: 'soon' }
    case 'in_progress': {
      if (pendingLines(wo).length) return { text: 'New work to approve', tone: 'soon' }
      const lines = approvedLines(wo)
      const done = lines.filter((l) => l.done).length
      return { text: `${done} of ${lines.length} done`, tone: done === lines.length ? 'good' : 'plain' }
    }
    case 'quality_check':
      return { text: 'Road test', tone: 'signal' }
    default:
      if (wo.invoice?.status === 'paid') return { text: 'Paid', tone: 'good' }
      return wo.invoice ? { text: 'Invoice sent', tone: 'soon' } : { text: 'Nothing to pay', tone: 'plain' }
  }
}

function JobCard({ wo }: { wo: WorkOrder }) {
  const asset = useShop((s) => s.assets.find((a) => a.id === wo.assetId))
  const customer = useShop((s) => s.customers.find((c) => c.id === wo.customerId))
  const tech = useShop((s) => s.technicians.find((t) => t.id === wo.assignedTechIds[0]))
  const moveStage = useShop((s) => s.moveStage)
  const [dragging, setDragging] = useState(false)
  const total = jobTotal(wo)
  const flag = status(wo)
  const late = new Date(wo.promisedAt).getTime() < Date.now()
  const today = dayDiff(wo.promisedAt) === 0

  return (
    <li
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', wo.id)
        e.dataTransfer.effectAllowed = 'move'
        setDragging(true)
      }}
      onDragEnd={() => setDragging(false)}
      className={cn('panel relative overflow-hidden hover:border-edge', dragging && 'opacity-50')}
    >
      <Link to={`/jobs/${wo.id}`} className="block focus-visible:-outline-offset-3">
        <div className="relative">
          <VehiclePhoto asset={asset} className="aspect-[2/1] w-full" />
          {(wo.priority === 'urgent' || wo.priority === 'high') && (
            <span className="absolute top-2 left-2 rounded-md bg-ink px-2 py-0.5 text-sm font-semibold text-white">
              {wo.priority === 'urgent' ? 'Urgent' : 'High priority'}
            </span>
          )}
        </div>
        <div className="px-3 pt-2.5 pb-2">
          <h3 className="text-lg leading-tight font-semibold">{vehicleName(asset)}</h3>
          <p className="truncate text-sm text-soft">{customer?.name}</p>
          <p className="mt-1.5 truncate text-sm">{wo.title}</p>
          <p className={cn('mt-2 flex items-center gap-1.5 text-sm', (late || today) && 'font-semibold', late && 'text-now')}>
            <Clock className="size-4 shrink-0" aria-hidden />
            <span className="sr-only">Promised </span>
            {whenLabel(wo.promisedAt)}
            {late && <span>(late)</span>}
          </p>
          <p className="mt-1.5 flex min-h-7 items-center gap-2 text-sm">
            {tech ? (
              <>
                <Avatar tech={tech} />
                <span className="truncate">{tech.name}</span>
              </>
            ) : (
              <span className="text-soft">No technician yet</span>
            )}
          </p>
        </div>
      </Link>
      <div className="flex items-center justify-between gap-2 border-t border-line px-3 py-2">
        <Tag tone={flag.tone} className="px-1.5">
          {flag.text}
        </Tag>
        <span className="num font-semibold whitespace-nowrap">{total ? money(total).replace(/\.\d\d$/, '') : ''}</span>
      </div>
      <label className="block border-t border-line text-sm text-soft md:sr-only md:focus-within:not-sr-only">
        <span className="sr-only">Move {vehicleName(asset)} to another column</span>
        <select
          className="h-11 w-full bg-white px-2 font-semibold text-ink"
          value={wo.stage}
          onChange={(e) => moveStage(wo.id, e.target.value as Stage)}
        >
          {STAGES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.id === wo.stage ? `In: ${s.label}` : `Move to: ${s.label}`}
            </option>
          ))}
        </select>
      </label>
    </li>
  )
}

export default function Board() {
  const workOrders = useShop((s) => s.workOrders)
  const customers = useShop((s) => s.customers)
  const assets = useShop((s) => s.assets)
  const technicians = useShop((s) => s.technicians)
  const viewer = useShop((s) => s.viewer)
  const moveStage = useShop((s) => s.moveStage)
  const [query, setQuery] = useState('')
  const [techId, setTechId] = useState<string | null>(null)
  const [tab, setTab] = useState<Stage>('diagnosis')
  const [over, setOver] = useState<Stage | null>(null)

  const chosenTech = techId ?? (viewer === 'desk' ? '' : viewer)
  const open = workOrders.filter((w) => w.stage !== 'closed')
  const shown = open
    .filter((w) => {
      if (chosenTech === 'none' ? w.assignedTechIds.length : chosenTech && !w.assignedTechIds.includes(chosenTech)) return false
      const customer = customers.find((c) => c.id === w.customerId)
      const asset = assets.find((a) => a.id === w.assetId)
      const text = `${w.number} ${w.title} ${customer?.name} ${customer?.phone} ${vehicleName(asset)} ${asset?.plate}`.toLowerCase()
      return text.includes(query.trim().toLowerCase())
    })
    .sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || a.promisedAt.localeCompare(b.promisedAt))
  const dueToday = open.filter((w) => w.stage !== 'ready_pickup' && dayDiff(w.promisedAt) <= 0).length
  const filtered = Boolean(query || chosenTech)

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="mr-auto">
          <h1 className="text-3xl">Job board</h1>
          <p className="text-soft">
            {open.length} vehicles in the shop.{' '}
            {dueToday ? `${dueToday} still to finish today.` : 'Nothing left to finish today.'}
          </p>
        </div>
        <label className="relative w-full sm:w-60 xl:w-72">
          <span className="sr-only">Search jobs</span>
          <Search className="pointer-events-none absolute top-3 left-3 size-5 text-soft" aria-hidden />
          <input
            className="field pl-10"
            type="search"
            placeholder="Name, vehicle or plate"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select className="field w-auto max-w-full min-w-0 flex-1 sm:max-w-56 sm:flex-none" aria-label="Filter by technician" value={chosenTech} onChange={(e) => setTechId(e.target.value)}>
          <option value="">Every technician</option>
          {technicians
            .filter((t) => t.active)
            .map((t) => (
              <option key={t.id} value={t.id}>
                {t.id === viewer ? `My jobs (${t.name})` : t.name}
              </option>
            ))}
          <option value="none">No technician yet</option>
        </select>
        {viewer === 'desk' && (
          <Link to="/check-in" className="btn-main">
            <Plus className="size-5" aria-hidden />
            Check in a vehicle
          </Link>
        )}
      </div>

      <div role="group" aria-label="Choose a column" className="-mx-4 mb-3 flex gap-2 relative overflow-x-auto px-4 pb-1 md:hidden">
        {BOARD_STAGES.map((s) => (
          <button
            key={s.id}
            aria-pressed={tab === s.id}
            onClick={() => setTab(s.id)}
            className={cn('btn px-3', tab === s.id ? 'border-ink bg-ink text-white' : 'border-line bg-white')}
          >
            {s.label}
            <span className="num">{shown.filter((w) => w.stage === s.id).length}</span>
          </button>
        ))}
      </div>

      {filtered && !shown.length ? (
        <div className="panel">
          <Empty title="No jobs match">
            <button
              className="link min-h-11"
              onClick={() => {
                setQuery('')
                setTechId('')
              }}
            >
              Show every job
            </button>
          </Empty>
        </div>
      ) : (
        <div className="md:-mx-6 md:overflow-x-auto md:relative md:px-6 md:pb-3">
          <div className="grid gap-3 md:min-w-[1292px] md:grid-cols-6">
            {BOARD_STAGES.map((s) => {
              const jobs = shown.filter((w) => w.stage === s.id)
              return (
                <section
                  key={s.id}
                  aria-label={s.label}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setOver(s.id)
                  }}
                  onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setOver(null)}
                  onDrop={(e) => {
                    e.preventDefault()
                    setOver(null)
                    moveStage(e.dataTransfer.getData('text/plain'), s.id)
                  }}
                  className={cn(
                    'min-w-0 rounded-lg md:block md:min-h-[60vh] md:bg-lane md:p-2',
                    tab !== s.id && 'hidden',
                    over === s.id && 'md:outline-3 md:outline-signal',
                  )}
                >
                  <h2 className="hidden items-baseline justify-between px-1 pt-0.5 pb-2 text-lg md:flex">
                    {s.label}
                    <span className="num text-base font-semibold text-soft">{jobs.length}</span>
                  </h2>
                  {jobs.length ? (
                    <ul className="grid gap-2 sm:max-md:grid-cols-2">
                      {jobs.map((w) => (
                        <JobCard key={w.id} wo={w} />
                      ))}
                    </ul>
                  ) : (
                    <p className="px-1 py-3 text-sm text-soft">No vehicles here{filtered ? ' for this filter' : ''}.</p>
                  )}
                </section>
              )
            })}
          </div>
        </div>
      )}
    </>
  )
}
