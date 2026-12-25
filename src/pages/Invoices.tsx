import { useState } from 'react'
import { Link } from 'react-router-dom'

import { Field } from '@/components/Form'
import { Empty, Modal, PageHead, Tag, VehiclePhoto, vehicleName } from '@/components/ui'
import { cn, computeTotals, dayDiff, formatDate, money } from '@/lib/utils'
import { useShop } from '@/store/useShop'
import type { Invoice, WorkOrder } from '@/types'

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'sent', label: 'Not paid' },
  { id: 'paid', label: 'Paid' },
] as const

function TakePayment({ wo, onClose }: { wo: WorkOrder; onClose: () => void }) {
  const pay = useShop((s) => s.markInvoicePaid)
  const [method, setMethod] = useState<NonNullable<Invoice['paymentMethod']>>('card')
  const total = computeTotals(wo).total
  return (
    <Modal
      title={`Take payment for ${wo.invoice?.number}`}
      onClose={onClose}
      footer={
        <button
          className="btn-main"
          onClick={() => {
            pay(wo.id, method)
            onClose()
          }}
        >
          Mark {money(total)} as paid
        </button>
      }
    >
      <Field label="Paid by">
        <select className="field" value={method} onChange={(e) => setMethod(e.target.value as typeof method)}>
          <option value="card">Card</option>
          <option value="cash">Cash</option>
          <option value="transfer">Bank transfer</option>
          <option value="check">Check</option>
        </select>
      </Field>
      <p className="mt-3 text-sm text-soft">Payments are simulated in this demo.</p>
    </Modal>
  )
}

export default function Invoices() {
  const workOrders = useShop((s) => s.workOrders)
  const customers = useShop((s) => s.customers)
  const assets = useShop((s) => s.assets)
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['id']>('all')
  const [paying, setPaying] = useState<WorkOrder | null>(null)
  const all = workOrders.filter((w) => w.invoice).sort((a, b) => b.invoice!.issuedAt.localeCompare(a.invoice!.issuedAt))
  const shown = all.filter((w) => filter === 'all' || w.invoice!.status === filter)
  const unpaid = all.filter((w) => w.invoice!.status === 'sent')
  const owed = unpaid.reduce((n, w) => n + computeTotals(w).total, 0)
  const month = all.filter((w) => w.invoice!.paidAt && dayDiff(w.invoice!.paidAt) > -30).reduce((n, w) => n + w.invoice!.amountPaid, 0)

  return (
    <>
      <PageHead
        title="Invoices"
        note={`${unpaid.length ? `${money(owed)} still to collect on ${unpaid.length} ${unpaid.length === 1 ? 'invoice' : 'invoices'}.` : 'Everything is paid.'} ${money(month)} paid in the last 30 days.`}
      >
        <div role="group" aria-label="Show" className="flex gap-2">
          {FILTERS.map((f) => (
            <button key={f.id} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)} className={cn('btn', filter === f.id ? 'border-ink bg-ink text-white' : 'border-edge bg-white')}>
              {f.label}
            </button>
          ))}
        </div>
      </PageHead>
      <div className="panel">
        {shown.length ? (
          <ul className="divide-y divide-line">
            {shown.map((w) => {
              const inv = w.invoice!
              const asset = assets.find((a) => a.id === w.assetId)
              return (
                <li key={w.id} className="grid grid-cols-[96px_1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-3 lg:grid-cols-[96px_1.2fr_1.4fr_150px_110px_210px]">
                  <VehiclePhoto asset={asset} className="h-15 w-24 rounded-md" />
                  <div>
                    <p className="font-semibold">{customers.find((c) => c.id === w.customerId)?.name}</p>
                    <p className="text-sm text-soft">
                      {inv.number}, {formatDate(inv.issuedAt)}
                    </p>
                  </div>
                  <div className="hidden lg:block">
                    <p>{vehicleName(asset)}</p>
                    <p className="text-sm text-soft">{w.title}</p>
                  </div>
                  <div className="max-lg:order-last max-lg:col-span-2">
                    <Tag tone={inv.status === 'paid' ? 'good' : 'soon'}>{inv.status === 'paid' ? `Paid by ${inv.paymentMethod}` : 'Not paid yet'}</Tag>
                  </div>
                  <p className="num text-right text-lg font-semibold">{money(computeTotals(w).total)}</p>
                  <div className="flex justify-end gap-2 max-lg:order-last max-lg:col-span-3">
                    {inv.status === 'sent' && (
                      <button className="btn-main px-3" onClick={() => setPaying(w)}>
                        Take payment
                      </button>
                    )}
                    <Link to={`/jobs/${w.id}?tab=invoice`} className="btn-plain px-3">
                      View<span className="sr-only"> {inv.number}</span>
                    </Link>
                  </div>
                </li>
              )
            })}
          </ul>
        ) : (
          <Empty title={filter === 'sent' ? 'Everything is paid' : 'No invoices here'}>Invoices are made when a vehicle passes its final check.</Empty>
        )}
      </div>
      {paying && <TakePayment wo={paying} onClose={() => setPaying(null)} />}
    </>
  )
}
