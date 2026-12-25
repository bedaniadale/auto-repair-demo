import { Check, Pencil, Trash2, X } from 'lucide-react'
import { useState } from 'react'

import { Field, Form } from '@/components/Form'
import { Empty, Modal, Tag } from '@/components/ui'
import { JOB_LIBRARY } from '@/data/jobLibrary'
import { SHOP } from '@/data/seed'
import { cn, estimateTotals, linePrice, money } from '@/lib/utils'
import { number, required, type Rule } from '@/lib/validate'
import { useShop } from '@/store/useShop'
import type { EstimateLine, WorkOrder } from '@/types'
import { useAddLibraryJob } from './useAddLibraryJob'

const SEVERITY = { now: ['now', 'Now'], soon: ['soon', 'Soon'], routine: ['plain', 'Routine'] } as const

type Draft = Omit<EstimateLine, 'id' | 'decision'>

function LineForm({ start, onSave, onClose }: { start: Draft; onSave: (d: Draft) => void; onClose: () => void }) {
  const parts = useShop((s) => s.parts)
  const [needed, setNeeded] = useState(start.parts)
  const rules: Record<string, Rule> = {
    title: required('the job, such as Front brake pads', 80),
    why: required('a reason the customer will understand', 400),
    laborHours: {
      check: (v, all) => number(0, 99, { decimals: 2 }).check(v, all) ?? (Number(v) === 0 && !needed.length ? 'Add some labor or at least one part.' : null),
    },
    laborRate: number(1, 500, { decimals: 2 }),
    ...Object.fromEntries(needed.map((p) => [`qty-${p.partId}`, number(1, 50)])),
  }
  return (
    <Modal
      title={start.title ? 'Edit job' : 'Write a job'}
      onClose={onClose}
      footer={
        <>
          <button className="btn-plain" onClick={onClose}>
            Cancel
          </button>
          <button form="line-form" className="btn-main">
            Save job
          </button>
        </>
      }
    >
      <Form
        id="line-form"
        className="grid gap-4"
        rules={rules}
        onValid={(f) => {
          onSave({
            ...start,
            title: f.title!,
            why: f.why!,
            severity: f.severity as Draft['severity'],
            laborHours: Number(f.laborHours),
            laborRate: Number(f.laborRate),
            parts: needed.map((p) => ({ ...p, quantity: Number(f[`qty-${p.partId}`]) })),
          })
          onClose()
        }}
      >
        <Field label="Job">
          <input className="field" name="title" defaultValue={start.title} />
        </Field>
        <Field label="Why it is needed" hint="The customer reads this on their phone.">
          <textarea className="field" rows={3} name="why" defaultValue={start.why} />
        </Field>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Field label="Labor hours">
            <input className="field" type="number" name="laborHours" min={0} max={99} step={0.1} defaultValue={start.laborHours} />
          </Field>
          <Field label="Rate per hour">
            <input className="field" type="number" name="laborRate" min={1} max={500} defaultValue={start.laborRate} />
          </Field>
          <Field label="How soon" className="col-span-2 sm:col-span-1">
            <select className="field" name="severity" defaultValue={start.severity}>
              <option value="now">Now</option>
              <option value="soon">Soon</option>
              <option value="routine">Routine</option>
            </select>
          </Field>
        </div>
        <fieldset>
          <legend className="mb-1 text-sm font-semibold">Parts</legend>
          <div className="grid gap-2">
            {needed.map((p) => {
              const name = parts.find((x) => x.id === p.partId)?.name ?? 'Part'
              return (
                <div key={p.partId} className="flex items-end gap-2">
                  <Field label={`${name}, how many?`} className="flex-1">
                    <input className="field" name={`qty-${p.partId}`} type="number" min={1} max={50} defaultValue={p.quantity} />
                  </Field>
                  <button type="button" className="btn-quiet w-11 self-start px-0 mt-6" aria-label={`Remove ${name}`} onClick={() => setNeeded(needed.filter((x) => x !== p))}>
                    <X className="size-5" />
                  </button>
                </div>
              )
            })}
            <select
              className="field"
              aria-label="Add a part"
              value=""
              onChange={(e) => {
                const part = parts.find((x) => x.id === e.target.value)
                if (part) setNeeded([...needed, { partId: part.id, quantity: 1, unitPrice: part.unitPrice }])
              }}
            >
              <option value="">Add a part</option>
              {parts
                .filter((x) => !needed.some((p) => p.partId === x.id))
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}, {money(x.unitPrice)} ({x.quantityOnHand} in stock)
                  </option>
                ))}
            </select>
          </div>
        </fieldset>
      </Form>
    </Modal>
  )
}

export function EstimateTab({ wo }: { wo: WorkOrder }) {
  const parts = useShop((s) => s.parts)
  const lead = useShop((s) => s.technicians.find((t) => t.id === wo.assignedTechIds[0]))
  const add = useShop((s) => s.addEstimateLine)
  const update = useShop((s) => s.updateEstimateLine)
  const remove = useShop((s) => s.removeEstimateLine)
  const updateWorkOrder = useShop((s) => s.updateWorkOrder)
  const addJob = useAddLibraryJob(wo)
  const [editing, setEditing] = useState<EstimateLine | 'new' | null>(null)
  const { lines, status } = wo.estimate
  const canAdd = status !== 'sent' && !wo.invoice && wo.stage !== 'closed' && wo.stage !== 'ready_pickup'
  const counted = lines.filter((l) => l.decision !== 'declined')
  const t = estimateTotals(counted, wo)

  return (
    <>
      {status === 'sent' && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-soon-soft px-4 py-2">
          <p>The customer is deciding, so the estimate is locked.</p>
          <button className="btn-plain" onClick={() => updateWorkOrder(wo.id, { estimate: { ...wo.estimate, status: 'draft' } })}>
            Take it back to edit
          </button>
        </div>
      )}
      {lines.length === 0 && <Empty title="No work on the estimate yet">Pick a common job below, or write your own.</Empty>}
      <ul>
        {lines.map((l) => {
          const [tone, label] = SEVERITY[l.severity]
          const editable = l.decision === 'pending' && status !== 'sent'
          return (
            <li key={l.id} className="grid gap-x-6 gap-y-2 border-b border-line px-4 py-4 md:grid-cols-[1fr_auto]">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className={cn('text-xl', l.decision === 'declined' && 'text-soft line-through')}>{l.title}</h3>
                  <Tag tone={tone}>{label}</Tag>
                </div>
                <p className="mt-1 max-w-[62ch]">{l.why}</p>
                <ul className="num mt-2 grid gap-0.5 text-sm text-soft">
                  <li>
                    Labor, {l.laborHours} hrs at {money(l.laborRate)}
                  </li>
                  {l.parts.map((p) => {
                    const part = parts.find((x) => x.id === p.partId)
                    const short = l.decision === 'pending' && (part?.quantityOnHand ?? 0) < p.quantity
                    return (
                      <li key={p.partId}>
                        {p.quantity} × {part?.name}, {money(p.unitPrice)} each
                        {l.decision === 'pending' && (
                          <span className={cn('font-semibold', short ? 'text-now' : 'text-good')}>
                            {short ? ' (not enough in stock, will be ordered)' : ` (${part?.quantityOnHand} in stock)`}
                          </span>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>
              <div className="flex items-center justify-between gap-3 md:flex-col md:items-end md:justify-start">
                <span className="num font-head text-xl font-bold">{money(linePrice(l))}</span>
                {l.decision === 'approved' && (
                  <Tag tone="good">
                    <Check className="size-4" aria-hidden />
                    Approved
                  </Tag>
                )}
                {l.decision === 'declined' && <Tag>Declined</Tag>}
                {l.decision === 'pending' && status === 'sent' && <Tag tone="soon">Waiting</Tag>}
                {editable && (
                  <div className="flex">
                    <button className="btn-quiet w-11 px-0" aria-label={`Edit ${l.title}`} onClick={() => setEditing(l)}>
                      <Pencil className="size-5" />
                    </button>
                    <button className="btn-quiet w-11 px-0" aria-label={`Remove ${l.title}`} onClick={() => remove(wo.id, l.id)}>
                      <Trash2 className="size-5" />
                    </button>
                  </div>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      <div className="grid gap-6 px-4 py-4 md:grid-cols-[1fr_300px]">
        <div className="no-print">
          {canAdd && (
            <div className="flex flex-wrap gap-2">
              <select
                className="field w-auto min-w-0 flex-1 basis-56"
                aria-label="Add a common job"
                value=""
                onChange={(e) => {
                  const job = JOB_LIBRARY.find((j) => j.id === e.target.value)
                  if (job) addJob(job)
                }}
              >
                <option value="">Add a common job</option>
                {JOB_LIBRARY.filter((j) => !lines.some((l) => l.title === j.title)).map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title}
                  </option>
                ))}
              </select>
              <button className="btn-plain" onClick={() => setEditing('new')}>
                Write a job
              </button>
            </div>
          )}
          {canAdd && status === 'answered' && <p className="mt-2 text-sm text-soft">New work goes back to the customer to approve before anyone starts it.</p>}
        </div>
        {lines.length > 0 && (
          <dl className="num grid grid-cols-[1fr_auto] gap-x-4 gap-y-1">
            <dt>Labor</dt>
            <dd className="text-right">{money(t.laborTotal)}</dd>
            <dt>Parts</dt>
            <dd className="text-right">{money(t.partsTotal)}</dd>
            <dt>Shop supplies</dt>
            <dd className="text-right">{money(t.shopSupplies)}</dd>
            {t.discountAmount > 0 && (
              <>
                <dt>Discount, {wo.discount}%</dt>
                <dd className="text-right">-{money(t.discountAmount)}</dd>
              </>
            )}
            <dt>Tax, {wo.taxRate}%</dt>
            <dd className="text-right">{money(t.taxAmount)}</dd>
            <dt className="border-t border-line pt-1 font-head text-xl font-bold">Total</dt>
            <dd className="border-t border-line pt-1 text-right font-head text-xl font-bold">{money(t.total)}</dd>
          </dl>
        )}
      </div>
      {editing && (
        <LineForm
          start={
            editing === 'new'
              ? { title: '', why: '', severity: 'soon', laborHours: 1, laborRate: lead?.hourlyRate ?? SHOP.laborRateDefault, parts: [] }
              : editing
          }
          onSave={(d) => (editing === 'new' ? add(wo.id, d) : update(wo.id, editing.id, d))}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  )
}
