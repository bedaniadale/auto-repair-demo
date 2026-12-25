import { Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { Field, Form } from '@/components/Form'
import { Empty, Modal, PageHead, Tag } from '@/components/ui'
import { cn, money, whenInline } from '@/lib/utils'
import { number, required, tidy, type Rule } from '@/lib/validate'
import { useShop } from '@/store/useShop'
import type { Part } from '@/types'

const PART_RULES: Record<string, Rule> = {
  name: required('the part’s name', 60),
  sku: required('a part number', 20),
  category: required('a category, such as Brakes', 30),
  supplier: required('who you buy it from', 40),
  location: required('the shelf it lives on', 12),
  unitCost: number(0, 20_000, { decimals: 2 }),
  unitPrice: number(0.01, 20_000, { decimals: 2 }),
  reorderPoint: number(0, 500),
  quantityOnHand: number(0, 5_000),
}

const MOST_PER_DELIVERY = 500
const deliveryRule = number(1, MOST_PER_DELIVERY)

function PartForm({ part, onClose }: { part?: Part; onClose: () => void }) {
  const add = useShop((s) => s.addPart)
  const update = useShop((s) => s.updatePart)
  const text = (name: keyof Part, label: string) => (
    <Field label={label}>
      <input className="field" name={name} defaultValue={part?.[name]} />
    </Field>
  )
  const num = (name: keyof Part, label: string, step = 1) => (
    <Field label={label}>
      <input className="field" name={name} type="number" min={0} step={step} defaultValue={part?.[name]} />
    </Field>
  )
  return (
    <Modal
      title={part ? 'Edit part' : 'Add a part'}
      onClose={onClose}
      footer={
        <>
          <button className="btn-plain" onClick={onClose}>
            Cancel
          </button>
          <button form="part-form" className="btn-main">
            Save part
          </button>
        </>
      }
    >
      <Form
        id="part-form"
        className="grid gap-4 sm:grid-cols-2"
        rules={PART_RULES}
        onValid={(f) => {
          const next: Omit<Part, 'id'> = {
            name: f.name!,
            sku: f.sku!,
            category: f.category!,
            supplier: f.supplier!,
            location: f.location!,
            unitCost: Number(f.unitCost),
            unitPrice: Number(f.unitPrice),
            reorderPoint: Number(f.reorderPoint),
            quantityOnHand: part?.quantityOnHand ?? Number(f.quantityOnHand),
          }
          if (part) update(part.id, next)
          else add(next)
          onClose()
        }}
      >
        <div className="sm:col-span-2">{text('name', 'Name')}</div>
        {text('sku', 'Part number')}
        {text('category', 'Category')}
        {text('supplier', 'Supplier')}
        {text('location', 'Shelf')}
        {num('unitCost', 'You pay', 0.01)}
        {num('unitPrice', 'Customer pays', 0.01)}
        {num('reorderPoint', 'Reorder when down to')}
        {!part && num('quantityOnHand', 'In stock now')}
      </Form>
    </Modal>
  )
}

function Receive({ part, onClose }: { part: Part; onClose: () => void }) {
  const restock = useShop((s) => s.restock)
  const workOrders = useShop((s) => s.workOrders)
  const waiting = workOrders.filter((w) => w.partOrders.some((o) => o.partId === part.id))
  const needed = waiting.flatMap((w) => w.partOrders).filter((o) => o.partId === part.id)
  const suggested = needed.reduce((n, o) => n + o.quantity, 0) + Math.max(part.reorderPoint * 2 - part.quantityOnHand, 1)
  const [text, setText] = useState(String(Math.min(suggested, MOST_PER_DELIVERY)))
  const problem = deliveryRule.check(tidy(text), {})
  const qty = Number(text)
  return (
    <Modal
      title="Receive a delivery"
      onClose={onClose}
      footer={
        <button
          className="btn-main"
          disabled={!!problem}
          onClick={() => {
            restock(part.id, qty, `Delivered by ${part.supplier}`)
            onClose()
          }}
        >
          {problem ? 'Add to stock' : `Add ${qty} to stock`}
        </button>
      }
    >
      <p className="font-head text-lg font-semibold">{part.name}</p>
      <p className="text-soft">
        {part.quantityOnHand} in stock, from {part.supplier}
      </p>
      <Field label="How many arrived?" problem={problem} className="mt-4 max-w-64">
        <input className="field" type="number" min={1} max={MOST_PER_DELIVERY} value={text} onChange={(e) => setText(e.target.value)} />
      </Field>
      {waiting.length > 0 && (
        <p className="mt-4 rounded-md bg-soon-soft px-3 py-2">
          {waiting.map((w) => w.number).join(' and ')} {waiting.length === 1 ? 'is' : 'are'} waiting for this. {waiting.length === 1 ? 'That job gets its part first and moves' : 'Those jobs get theirs first and move'} to In repair.
        </p>
      )}
    </Modal>
  )
}

export default function Parts() {
  const parts = useShop((s) => s.parts)
  const movements = useShop((s) => s.movements)
  const workOrders = useShop((s) => s.workOrders)
  const [query, setQuery] = useState('')
  const [lowOnly, setLowOnly] = useState(false)
  const [editing, setEditing] = useState<Part | 'new' | null>(null)
  const [receiving, setReceiving] = useState<Part | null>(null)
  const low = parts.filter((p) => p.quantityOnHand <= p.reorderPoint)
  const shown = (lowOnly ? low : parts).filter((p) => `${p.name} ${p.sku} ${p.category} ${p.supplier} ${p.location}`.toLowerCase().includes(query.trim().toLowerCase()))
  const onOrder = (id: string) => workOrders.filter((w) => w.partOrders.some((o) => o.partId === id))

  return (
    <>
      <PageHead title="Parts" note={low.length ? `${low.length} parts are low or out. Reorder them before the next job needs them.` : 'Everything is above its reorder level.'}>
        <label className="relative w-full sm:w-72">
          <span className="sr-only">Search parts</span>
          <Search className="pointer-events-none absolute top-3 left-3 size-5 text-soft" aria-hidden />
          <input className="field pl-10" type="search" placeholder="Part, number or shelf" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <button aria-pressed={lowOnly} className={cn('btn', lowOnly ? 'border-ink bg-ink text-white' : 'border-edge bg-white')} onClick={() => setLowOnly(!lowOnly)}>
          Low stock only
        </button>
        <button className="btn-main" onClick={() => setEditing('new')}>
          <Plus className="size-5" aria-hidden />
          Add a part
        </button>
      </PageHead>
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[1fr_340px]">
        <div className="panel relative overflow-x-auto">
          {shown.length ? (
            <table className="table w-full min-w-[760px]">
              <thead>
                <tr>
                  <th>Part</th>
                  <th>Shelf</th>
                  <th className="text-right!">In stock</th>
                  <th>Status</th>
                  <th className="text-right!">Price</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((p) => {
                  const jobs = onOrder(p.id)
                  return (
                    <tr key={p.id}>
                      <td>
                        <span className="font-semibold">{p.name}</span>
                        <span className="block text-sm text-soft">
                          {p.sku}, {p.supplier}
                        </span>
                      </td>
                      <td className="whitespace-nowrap">{p.location}</td>
                      <td className="num text-right font-head text-xl font-bold">{p.quantityOnHand}</td>
                      <td>
                        {p.quantityOnHand === 0 ? (
                          <Tag tone="now">Out of stock</Tag>
                        ) : p.quantityOnHand <= p.reorderPoint ? (
                          <Tag tone="soon">Low, reorder at {p.reorderPoint}</Tag>
                        ) : (
                          <Tag tone="good">In stock</Tag>
                        )}
                        {jobs.map((w) => (
                          <Link key={w.id} to={`/jobs/${w.id}`} className="link mt-1 block text-sm">
                            {w.number} is waiting
                          </Link>
                        ))}
                      </td>
                      <td className="num text-right">
                        {money(p.unitPrice)}
                        <span className="block text-sm text-soft">costs {money(p.unitCost)}</span>
                      </td>
                      <td className="text-right whitespace-nowrap">
                        <button className="btn-plain px-3" onClick={() => setReceiving(p)}>
                          Receive<span className="sr-only"> {p.name}</span>
                        </button>
                        <button className="btn-quiet ml-1" onClick={() => setEditing(p)}>
                          Edit<span className="sr-only"> {p.name}</span>
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          ) : (
            <Empty title="No parts match">
              <button
                className="link min-h-11"
                onClick={() => {
                  setQuery('')
                  setLowOnly(false)
                }}
              >
                Show every part
              </button>
            </Empty>
          )}
        </div>
        <section className="panel p-4">
          <h2 className="text-xl">Latest stock changes</h2>
          <ul className="mt-2 divide-y divide-line">
            {movements.slice(0, 10).map((m) => (
              <li key={m.id} className="flex items-start gap-3 py-2.5">
                <span className={cn('num w-9 font-head text-lg font-bold', m.delta > 0 && 'text-good')}>
                  {m.delta > 0 ? '+' : ''}
                  {m.delta}
                </span>
                <span>
                  {parts.find((p) => p.id === m.partId)?.name}
                  <span className="block text-sm text-soft">
                    {m.note}, {whenInline(m.at)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
      {editing && <PartForm part={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
      {receiving && <Receive part={receiving} onClose={() => setReceiving(null)} />}
    </>
  )
}
