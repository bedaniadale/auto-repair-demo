import { Field, Form } from '@/components/Form'
import { Empty, Tag } from '@/components/ui'
import { approvedLines } from '@/lib/rules'
import { stageMeta } from '@/lib/stages'
import { cn, money, whenInline, whenLabel } from '@/lib/utils'
import { number, required } from '@/lib/validate'
import { useShop } from '@/store/useShop'
import type { WorkOrder } from '@/types'

const EXTRA_TIME_RULES = { what: required('what took longer', 80), hours: number(0.1, 24, { decimals: 2 }) }

export function WorkTab({ wo }: { wo: WorkOrder }) {
  const technicians = useShop((s) => s.technicians)
  const parts = useShop((s) => s.parts)
  const update = useShop((s) => s.updateEstimateLine)
  const returnPart = useShop((s) => s.returnPartLine)
  const addLabor = useShop((s) => s.addLabor)
  const lines = approvedLines(wo)
  const working = wo.stage === 'in_progress'
  const unlocked = !wo.invoice && wo.stage !== 'closed'
  const lead = wo.assignedTechIds[0]
  const techName = (id: string) => technicians.find((t) => t.id === id)?.name ?? 'Not assigned yet'

  if (!lines.length) {
    return <Empty title="No approved work yet">Work shows up here as soon as the customer approves it. Parts are taken from stock at the same moment.</Empty>
  }

  return (
    <div className="grid grid-cols-1 gap-7 p-4">
      <section>
        <h2 className="text-xl">Approved work</h2>
        <ul className="mt-2 divide-y divide-line rounded-md border border-line">
          {lines.map((l) => (
            <li key={l.id}>
              <label className={cn('flex min-h-14 items-center gap-3 px-3 py-2', working ? 'cursor-pointer hover:bg-floor' : 'cursor-default')}>
                <input
                  type="checkbox"
                  className="size-6 accent-good"
                  checked={!!l.done}
                  disabled={!working}
                  onChange={(e) => update(wo.id, l.id, { done: e.target.checked })}
                />
                <span className="flex-1 text-lg">{l.title}</span>
                <span className="num text-sm text-soft">{l.laborHours} hrs</span>
              </label>
            </li>
          ))}
        </ul>
        {wo.stage === 'waiting_parts' && <p className="mt-2 text-sm text-soft">You can tick work off once the parts are in and the job moves to In repair.</p>}
      </section>

      <section>
        <h2 className="text-xl">Parts for this job</h2>
        <div className="mt-2 relative overflow-x-auto rounded-md border border-line">
          <table className="table w-full min-w-[520px]">
            <thead>
              <tr>
                <th>Part</th>
                <th className="text-right!">Qty</th>
                <th className="text-right!">Price</th>
                <th>Status</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="num">
              {wo.partOrders.map((o) => (
                <tr key={o.id}>
                  <td>{o.name}</td>
                  <td className="text-right">{o.quantity}</td>
                  <td className="text-right">{money(o.unitPrice * o.quantity)}</td>
                  <td>
                    <Tag tone="soon">Due {whenInline(o.expectedAt)}</Tag>
                  </td>
                  <td />
                </tr>
              ))}
              {wo.partLines.map((p) => (
                <tr key={p.id}>
                  <td>
                    {p.name}
                    <span className="block text-sm text-soft">Shelf {parts.find((x) => x.id === p.partId)?.location}</span>
                  </td>
                  <td className="text-right">{p.quantity}</td>
                  <td className="text-right">{money(p.unitPrice * p.quantity)}</td>
                  <td>
                    <Tag tone="good">Taken from stock</Tag>
                  </td>
                  <td className="text-right">
                    {unlocked && (
                      <button className="btn-quiet text-sm" onClick={() => returnPart(wo.id, p.id)}>
                        Put back
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="text-xl">Labor</h2>
        <ul className="mt-2 divide-y divide-line rounded-md border border-line">
          {wo.laborEntries.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center justify-between gap-x-4 px-3 py-2.5">
              <span>
                {l.description}
                <span className="block text-sm text-soft">{techName(l.technicianId)}</span>
              </span>
              <span className="num text-right">
                {l.hours} hrs
                <span className="block text-sm text-soft">{l.billable ? money(l.hours * l.rate) : 'Not billed'}</span>
              </span>
            </li>
          ))}
        </ul>
        {unlocked && lead && (
          <Form
            key={wo.laborEntries.length}
            className="mt-2 flex flex-wrap items-start gap-2"
            rules={EXTRA_TIME_RULES}
            onValid={(f) =>
              addLabor(wo.id, { technicianId: lead, description: f.what!, hours: Number(f.hours), rate: 0, date: new Date().toISOString(), billable: false })
            }
          >
            <Field label="Extra time, not billed" className="flex-1 basis-52">
              <input className="field" name="what" placeholder="Seized bolt on the left side" />
            </Field>
            <Field label="Hours" className="w-32">
              <input className="field" name="hours" type="number" min={0.1} max={24} step={0.1} defaultValue={0.5} />
            </Field>
            <button className="btn-plain mt-6">Log time</button>
          </Form>
        )}
      </section>

      <section>
        <h2 className="text-xl">History</h2>
        <ol className="mt-2 grid gap-1.5">
          {[...wo.history].reverse().map((h) => (
            <li key={h.id} className="flex flex-wrap gap-x-3">
              <span className="w-40 text-soft">{whenLabel(h.at)}</span>
              <span>
                {stageMeta(h.to).label}, {h.by}
                {h.note && <span className="text-soft"> ({h.note})</span>}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
