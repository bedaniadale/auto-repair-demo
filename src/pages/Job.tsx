import { ArrowLeft, Camera, Check } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'

import { Field } from '@/components/Form'
import { Avatar, Empty, Modal, VehiclePhoto, vehicleName } from '@/components/ui'
import { nothingToDo } from '@/lib/rules'
import { PRIORITIES, STAGES, stageIndex } from '@/lib/stages'
import { cn, fileToDownscaledDataUrl, toLocalInput, whenInline } from '@/lib/utils'
import { promiseProblem } from '@/lib/validate'
import { EstimateTab } from '@/pages/job/EstimateTab'
import { Inspection } from '@/pages/job/Inspection'
import { InvoiceTab } from '@/pages/job/InvoiceTab'
import { Messages } from '@/pages/job/Messages'
import { NextStep } from '@/pages/job/NextStep'
import { PhonePreview } from '@/pages/job/PhonePreview'
import { WorkTab } from '@/pages/job/WorkTab'
import { useAsset, useCustomer, useShop, useWorkOrder } from '@/store/useShop'
import type { Priority, Stage, WorkOrder } from '@/types'

const TABS = [
  { id: 'inspection', label: 'Inspection' },
  { id: 'estimate', label: 'Estimate' },
  { id: 'work', label: 'Work and parts' },
  { id: 'messages', label: 'Messages' },
  { id: 'invoice', label: 'Invoice' },
]

const HOME_TAB: Record<Stage, string> = {
  intake: 'inspection',
  diagnosis: 'estimate',
  waiting_parts: 'work',
  in_progress: 'work',
  quality_check: 'work',
  ready_pickup: 'invoice',
  closed: 'invoice',
}

function Progress({ wo }: { wo: WorkOrder }) {
  const steps = STAGES.filter((s) => s.id !== 'waiting_parts' || wo.history.some((h) => h.to === 'waiting_parts'))
  const now = stageIndex(wo.stage)
  return (
    <ol className="flex gap-1" aria-label="Progress">
      {steps.map((s) => {
        const at = stageIndex(s.id)
        const done = at < now || wo.stage === 'closed'
        return (
          <li key={s.id} aria-current={at === now ? 'step' : undefined} className="min-w-0 flex-1">
            <span className={cn('block h-1.5 rounded-full', done ? 'bg-ink' : at === now ? 'bg-signal' : 'bg-line')} />
            <span className={cn('mt-1.5 hidden items-start gap-1 text-sm leading-tight md:flex', at === now ? 'font-semibold' : 'text-soft')}>
              {done && <Check className="size-4 shrink-0" aria-label="Done:" />}
              <span>{s.label}</span>
            </span>
            {at === now && <span className="sr-only md:hidden">{s.label}</span>}
          </li>
        )
      })}
    </ol>
  )
}

/** Saves when you leave the field, so a half-typed date is never stored. */
function PromisedFor({ wo, disabled }: { wo: WorkOrder; disabled: boolean }) {
  const update = useShop((s) => s.updateWorkOrder)
  const saved = toLocalInput(new Date(wo.promisedAt))
  const [value, setValue] = useState(saved)
  const [problem, setProblem] = useState<string | null>(null)
  return (
    <Field label="Promised for" problem={problem}>
      <input
        className="field"
        type="datetime-local"
        disabled={disabled}
        value={value}
        onChange={(e) => {
          setValue(e.target.value)
          setProblem(null)
        }}
        onBlur={() => {
          if (value === saved) return setProblem(null)
          const found = promiseProblem(value)
          setProblem(found)
          if (!found) update(wo.id, { promisedAt: new Date(value).toISOString() })
        }}
      />
    </Field>
  )
}

export default function Job() {
  const { id } = useParams()
  const wo = useWorkOrder(id)
  const asset = useAsset(wo?.assetId)
  const customer = useCustomer(wo?.customerId)
  const technicians = useShop((s) => s.technicians)
  const desk = useShop((s) => s.viewer === 'desk')
  const update = useShop((s) => s.updateWorkOrder)
  const updateAsset = useShop((s) => s.updateAsset)
  const assign = useShop((s) => s.assignTechnician)
  const unassign = useShop((s) => s.unassignTechnician)
  const remove = useShop((s) => s.deleteWorkOrder)
  const pushToast = useShop((s) => s.pushToast)
  const [params, setParams] = useSearchParams()
  const [phone, setPhone] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const navigate = useNavigate()

  // Moving to a new stage opens the tab that stage is about.
  const stage = wo?.stage
  const lastStage = useRef(stage)
  useEffect(() => {
    if (lastStage.current !== stage) {
      lastStage.current = stage
      setParams({}, { replace: true })
    }
  }, [stage, setParams])

  if (!wo) {
    return (
      <div className="panel">
        <Empty title="This job is not on the books">
          It may have been cancelled.{' '}
          <Link to="/" className="link">
            Go to the job board
          </Link>
        </Empty>
      </div>
    )
  }

  const tab = params.get('tab') ?? (nothingToDo(wo) ? 'estimate' : HOME_TAB[wo.stage])
  const open = wo.stage !== 'closed'
  const facts: [string, string | undefined][] = [
    ['Plate', asset?.plate],
    ['Mileage', `${wo.intake.mileage.toLocaleString('en-US')} mi`],
    ['Engine', asset?.engine],
    ['Fuel', `${wo.intake.fuelLevel}%`],
    ['VIN', asset?.serial],
    ['Left in vehicle', wo.intake.itemsLeftWithUnit || undefined],
  ]

  return (
    <>
      <div className="no-print mb-3 flex flex-wrap items-center justify-between gap-2">
        <Link to="/" className="inline-flex min-h-11 items-center gap-2 font-semibold hover:underline">
          <ArrowLeft className="size-5" aria-hidden />
          Job board
        </Link>
        {desk && open && !wo.invoice && (
          <button className="btn-quiet text-soft" onClick={() => setCancelling(true)}>
            Cancel this job
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_330px]">
        <div className="no-print panel overflow-hidden lg:col-start-1">
          <div className="grid md:grid-cols-[300px_1fr] xl:grid-cols-[380px_1fr]">
            <div className="relative">
              <VehiclePhoto asset={asset} className="aspect-[16/10] size-full" />
              <label className="absolute bottom-2 left-2 grid size-11 cursor-pointer place-items-center rounded-md bg-white/95 has-focus-visible:outline-3">
                <Camera className="size-5" aria-hidden />
                <span className="sr-only">Change the vehicle photo</span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    if (!file || !asset) return
                    try {
                      updateAsset(asset.id, { photo: await fileToDownscaledDataUrl(file) })
                    } catch {
                      pushToast('error', 'That file could not be read. Try a JPG or PNG photo.')
                    }
                  }}
                />
              </label>
            </div>
            <div className="flex flex-col p-4 md:px-6">
              <p className="text-soft">
                {wo.number}, {wo.title.charAt(0).toLowerCase() + wo.title.slice(1)}
              </p>
              <h1 className="text-3xl">{vehicleName(asset)}</h1>
              <p className="mt-0.5">
                {desk ? (
                  <Link to={`/customers/${wo.customerId}`} className="link">
                    {customer?.name}
                  </Link>
                ) : (
                  customer?.name
                )}
                , {customer?.phone}
              </p>
              <dl className="mt-4 grid grid-cols-2 gap-x-5 gap-y-2.5 xl:grid-cols-3">
                {facts
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <div key={k} className="min-w-0">
                      <dt className="text-sm text-soft">{k}</dt>
                      <dd className="break-words">{v}</dd>
                    </div>
                  ))}
              </dl>
              {(asset?.notes || customer?.notes) && <p className="mt-3 rounded-md bg-soon-soft px-3 py-2 text-sm">{asset?.notes ?? customer?.notes}</p>}
            </div>
          </div>
          <div className="border-t border-line px-4 py-3 md:px-6">
            <Progress wo={wo} />
          </div>
        </div>

        <aside className="no-print grid gap-4 lg:sticky lg:top-20 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <NextStep key={`${wo.stage}${wo.estimate.status}`} wo={wo} openPhone={() => setPhone(true)} goTo={(t) => setParams({ tab: t })} />
          <div className="panel grid gap-4 p-4">
            <PromisedFor key={wo.promisedAt} wo={wo} disabled={!open || !desk} />
            <div>
              <p className="mb-1 text-sm font-semibold">Technicians</p>
              <ul className="grid gap-1">
                {wo.assignedTechIds.map((tid) => {
                  const t = technicians.find((x) => x.id === tid)
                  return t ? (
                    <li key={tid} className="flex min-h-11 items-center gap-2">
                      <Avatar tech={t} />
                      <span className="flex-1">{t.name}</span>
                      {open && desk && (
                        <button className="btn-quiet text-sm" onClick={() => unassign(wo.id, tid)}>
                          Remove<span className="sr-only"> {t.name}</span>
                        </button>
                      )}
                    </li>
                  ) : null
                })}
              </ul>
              {open && desk && (
                <select className="field" aria-label="Assign a technician" value="" onChange={(e) => assign(wo.id, e.target.value)}>
                  <option value="">Assign a technician</option>
                  {technicians
                    .filter((t) => t.active && !wo.assignedTechIds.includes(t.id))
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}, {t.specialty.toLowerCase()}
                      </option>
                    ))}
                </select>
              )}
            </div>
            <Field label="Priority">
              <select className="field" disabled={!open || !desk} value={wo.priority} onChange={(e) => update(wo.id, { priority: e.target.value as Priority })}>
                {PRIORITIES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </Field>
            <button className="btn-plain" onClick={() => setPhone(true)}>
              See what the customer sees
            </button>
            <p className="text-sm text-soft">
              Checked in {whenInline(wo.createdAt)} by {wo.intake.receivedBy}.
            </p>
          </div>
        </aside>

        <div className="panel min-w-0 lg:col-start-1">
          <div role="tablist" aria-label="Job sections" className="no-print flex relative overflow-x-auto border-b border-line px-2">
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setParams({ tab: t.id }, { replace: true })}
                className={cn(
                  'min-h-12 border-b-4 px-3 pt-1 font-semibold whitespace-nowrap focus-visible:-outline-offset-3 md:px-4',
                  tab === t.id ? 'border-signal' : 'border-transparent text-soft hover:text-ink',
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div role="tabpanel">
            {tab === 'inspection' && <Inspection wo={wo} />}
            {tab === 'estimate' && <EstimateTab wo={wo} />}
            {tab === 'work' && <WorkTab wo={wo} />}
            {tab === 'messages' && <Messages wo={wo} />}
            {tab === 'invoice' && <InvoiceTab wo={wo} />}
          </div>
        </div>
      </div>

      {phone && <PhonePreview wo={wo} onClose={() => setPhone(false)} />}
      {cancelling && (
        <Modal
          title="Cancel this job?"
          onClose={() => setCancelling(false)}
          footer={
            <>
              <button className="btn-plain" onClick={() => setCancelling(false)}>
                Keep the job
              </button>
              <button
                className="btn border-now bg-now text-white"
                onClick={() => {
                  remove(wo.id)
                  navigate('/')
                }}
              >
                Cancel the job
              </button>
            </>
          }
        >
          <p>
            {wo.number} comes off the board. {wo.partLines.length ? 'Parts taken for it go back into stock.' : 'No parts have been used on it.'}
          </p>
        </Modal>
      )}
    </>
  )
}
