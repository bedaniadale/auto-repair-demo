import { Printer } from 'lucide-react'

import { Mark } from '@/components/Layout'
import { Empty, Tag, vehicleName } from '@/components/ui'
import { SHOP } from '@/data/seed'
import { computeTotals, formatDate, money } from '@/lib/utils'
import { useAsset, useCustomer } from '@/store/useShop'
import type { WorkOrder } from '@/types'

const METHOD = { card: 'card', cash: 'cash', transfer: 'bank transfer', check: 'check' } as const

export function InvoiceTab({ wo }: { wo: WorkOrder }) {
  const customer = useCustomer(wo.customerId)
  const asset = useAsset(wo.assetId)
  const inv = wo.invoice
  if (!inv) return <Empty title="No invoice yet">It is made from the approved work when the vehicle passes its final check.</Empty>
  const t = computeTotals(wo)
  return (
    <div className="p-4 md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex gap-3">
          <Mark className="size-10" />
          <div>
            <p className="font-head text-xl font-bold">{SHOP.name}</p>
            <p className="text-sm text-soft">
              {SHOP.addressLine1}
              <br />
              {SHOP.addressLine2}
              <br />
              {SHOP.phone}
            </p>
          </div>
        </div>
        <div className="text-right">
          <h2 className="text-2xl">Invoice {inv.number}</h2>
          <p className="text-soft">{formatDate(inv.issuedAt)}</p>
          {inv.status === 'paid' ? (
            <Tag tone="good" className="mt-1">
              Paid by {METHOD[inv.paymentMethod ?? 'card']}, {formatDate(inv.paidAt)}
            </Tag>
          ) : (
            <Tag tone="soon" className="mt-1">
              Not paid yet
            </Tag>
          )}
        </div>
      </div>
      <p className="mt-6">
        <strong className="font-semibold">{customer?.name}</strong>
        <br />
        {vehicleName(asset)}, plate {asset?.plate || 'not recorded'}, {wo.intake.mileage.toLocaleString('en-US')} miles
      </p>
      <div className="mt-5 relative overflow-x-auto">
        <table className="table num w-full min-w-[440px]">
          <thead>
            <tr>
              <th className="pl-0!">Item</th>
              <th className="text-right!">Qty</th>
              <th className="text-right!">Each</th>
              <th className="pr-0! text-right!">Amount</th>
            </tr>
          </thead>
          <tbody>
            {wo.laborEntries
              .filter((l) => l.billable)
              .map((l) => (
                <tr key={l.id}>
                  <td className="pl-0!">Labor: {l.description}</td>
                  <td className="text-right">{l.hours} hrs</td>
                  <td className="text-right">{money(l.rate)}</td>
                  <td className="pr-0! text-right">{money(l.hours * l.rate)}</td>
                </tr>
              ))}
            {wo.partLines.map((p) => (
              <tr key={p.id}>
                <td className="pl-0!">{p.name}</td>
                <td className="text-right">{p.quantity}</td>
                <td className="text-right">{money(p.unitPrice)}</td>
                <td className="pr-0! text-right">{money(p.unitPrice * p.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <dl className="num mt-4 ml-auto grid max-w-xs grid-cols-[1fr_auto] gap-x-6 gap-y-1 border-t-2 border-ink pt-3">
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
        <dt className="font-head text-2xl font-bold">Total</dt>
        <dd className="text-right font-head text-2xl font-bold">{money(t.total)}</dd>
      </dl>
      <button className="btn-plain no-print mt-6" onClick={() => window.print()}>
        <Printer className="size-5" aria-hidden />
        Print invoice
      </button>
    </div>
  )
}
