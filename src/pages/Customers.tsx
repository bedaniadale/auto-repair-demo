import { ArrowLeft, Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { Field, Form } from '@/components/Form'
import { Empty, Modal, PageHead, Tag, VehiclePhoto, vehicleName } from '@/components/ui'
import { stageMeta } from '@/lib/stages'
import { cn, computeTotals, formatDate, money } from '@/lib/utils'
import { email, optional, phone, required, type Rule } from '@/lib/validate'
import { useCustomer, useShop } from '@/store/useShop'
import type { Customer } from '@/types'

const CONTACT = { sms: 'Prefers texts', email: 'Prefers email', phone: 'Prefers phone calls' }

const RULES: Record<string, Rule> = { name: required('the customer’s name', 60), phone, email, address: optional(120), notes: optional(300) }

function EditCustomer({ customer, onClose }: { customer: Customer; onClose: () => void }) {
  const update = useShop((s) => s.updateCustomer)
  const pushToast = useShop((s) => s.pushToast)
  return (
    <Modal
      title="Edit customer"
      onClose={onClose}
      footer={
        <button form="customer-form" className="btn-main">
          Save changes
        </button>
      }
    >
      <Form
        id="customer-form"
        className="grid gap-4 sm:grid-cols-2"
        rules={RULES}
        onValid={(values) => {
          update(customer.id, values as Partial<Customer>)
          pushToast('success', 'Customer details saved.')
          onClose()
        }}
      >
        {(
          [
            ['name', 'Name', 'text'],
            ['phone', 'Phone', 'tel'],
            ['email', 'Email', 'email'],
            ['address', 'Address', 'text'],
          ] as const
        ).map(([key, label, type]) => (
          <Field key={key} label={label}>
            <input className="field" name={key} type={type} defaultValue={customer[key]} />
          </Field>
        ))}
        <Field label="Best way to reach them">
          <select className="field" name="preferredContact" defaultValue={customer.preferredContact}>
            <option value="sms">Text</option>
            <option value="email">Email</option>
            <option value="phone">Phone call</option>
          </select>
        </Field>
        <Field label="Notes" className="sm:col-span-2">
          <textarea className="field" name="notes" rows={2} defaultValue={customer.notes} />
        </Field>
      </Form>
    </Modal>
  )
}

function Detail({ customer }: { customer: Customer }) {
  const assets = useShop((s) => s.assets)
  const workOrders = useShop((s) => s.workOrders)
  const [editing, setEditing] = useState(false)
  const jobs = workOrders.filter((w) => w.customerId === customer.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const spent = jobs.reduce((sum, w) => sum + (w.invoice?.amountPaid ?? 0), 0)

  return (
    <div className="grid grid-cols-1 gap-4">
      <section className="panel p-4 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-2xl">{customer.name}</h2>
            <p>
              {customer.phone}
              {customer.email && `, ${customer.email}`}
            </p>
            {customer.address && <p className="text-soft">{customer.address}</p>}
            <p className="mt-2">
              {CONTACT[customer.preferredContact]}. Customer since {formatDate(customer.createdAt)}. Has spent {money(spent)}.
            </p>
            {customer.notes && <p className="mt-2 rounded-md bg-soon-soft px-3 py-2">{customer.notes}</p>}
          </div>
          <button className="btn-plain" onClick={() => setEditing(true)}>
            Edit
          </button>
        </div>
      </section>
      {assets
        .filter((a) => a.customerId === customer.id)
        .map((a) => {
          const visits = jobs.filter((w) => w.assetId === a.id)
          const current = visits.find((w) => w.stage !== 'closed')
          const declined = visits.flatMap((w) => w.estimate.lines).filter((l) => l.decision === 'declined')
          return (
            <section key={a.id} className="panel grid overflow-hidden md:grid-cols-[260px_1fr]">
              <VehiclePhoto asset={a} className="aspect-[16/10] size-full max-md:aspect-[2/1]" />
              <div className="p-4 md:px-6">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-xl">{vehicleName(a)}</h3>
                    <p className="text-soft">
                      {a.color}, {a.mileage.toLocaleString('en-US')} miles{a.plate && `, plate ${a.plate}`}
                    </p>
                  </div>
                  {!current && (
                    <Link to={`/check-in?customer=${customer.id}&vehicle=${a.id}`} className="btn-plain">
                      Check in again
                    </Link>
                  )}
                </div>
                <ul className="mt-3 divide-y divide-line border-t border-line">
                  {visits.map((w) => (
                    <li key={w.id}>
                      <Link to={`/jobs/${w.id}`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5 hover:underline">
                        <span>
                          {w.title}
                          <span className="block text-sm text-soft">
                            {w.number}, {formatDate(w.createdAt)}
                          </span>
                        </span>
                        <span className="num flex items-center gap-3">
                          {w.stage !== 'closed' && <Tag tone="signal">{stageMeta(w.stage).label}</Tag>}
                          {computeTotals(w).total > 0 && money(computeTotals(w).total)}
                        </span>
                      </Link>
                    </li>
                  ))}
                  {!visits.length && <li className="py-2.5 text-soft">No visits yet.</li>}
                </ul>
                {declined.length > 0 && (
                  <p className="mt-1 text-sm">
                    <span className="font-semibold">Said no to before:</span> {declined.map((l) => l.title.toLowerCase()).join(', ')}. Worth asking again.
                  </p>
                )}
              </div>
            </section>
          )
        })}
      {editing && <EditCustomer customer={customer} onClose={() => setEditing(false)} />}
    </div>
  )
}

export default function Customers() {
  const { id } = useParams()
  const customers = useShop((s) => s.customers)
  const assets = useShop((s) => s.assets)
  const workOrders = useShop((s) => s.workOrders)
  const picked = useCustomer(id)
  const [query, setQuery] = useState('')
  const carsOf = (c: Customer) => assets.filter((a) => a.customerId === c.id)
  const shown = [...customers]
    .sort((a, b) => a.name.localeCompare(b.name))
    .filter((c) => `${c.name} ${c.phone} ${c.email} ${carsOf(c).map((a) => `${vehicleName(a)} ${a.plate}`)}`.toLowerCase().includes(query.trim().toLowerCase()))
  const current = picked ?? shown[0]

  return (
    <>
      <PageHead title="Customers" note={`${customers.length} people and the vehicles they bring in.`}>
        <Link to="/check-in" className="btn-main">
          <Plus className="size-5" aria-hidden />
          Check in a vehicle
        </Link>
      </PageHead>
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[340px_1fr]">
        <div className={cn('panel', picked && 'max-lg:hidden')}>
          <label className="relative block border-b border-line p-3">
            <span className="sr-only">Search customers</span>
            <Search className="pointer-events-none absolute top-6 left-6 size-5 text-soft" aria-hidden />
            <input className="field pl-10" type="search" placeholder="Name, phone or vehicle" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <ul className="overflow-y-auto lg:max-h-[calc(100dvh-280px)]">
            {shown.map((c) => {
              const inShop = workOrders.some((w) => w.customerId === c.id && w.stage !== 'closed')
              return (
                <li key={c.id}>
                  <Link
                    to={`/customers/${c.id}`}
                    aria-current={current?.id === c.id ? 'true' : undefined}
                    className={cn('flex items-center gap-3 border-b border-line px-3 py-2.5 focus-visible:-outline-offset-3 hover:bg-floor', current?.id === c.id && 'lg:bg-signal-soft')}
                  >
                    <VehiclePhoto asset={carsOf(c)[0]} className="h-12 w-19 shrink-0 rounded-md [&_svg]:size-5 [&>span]:text-[0px]" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{c.name}</span>
                      <span className="block truncate text-sm text-soft">
                        {carsOf(c)
                          .map((a) => `${a.make} ${a.model}`)
                          .join(', ')}
                      </span>
                    </span>
                    {inShop && <Tag tone="signal">In shop</Tag>}
                  </Link>
                </li>
              )
            })}
          </ul>
          {!shown.length && <Empty title="Nobody matches">Try part of a name, phone number or vehicle.</Empty>}
        </div>
        <div className={cn(!picked && 'max-lg:hidden')}>
          <Link to="/customers" className="mb-2 inline-flex min-h-11 items-center gap-2 font-semibold lg:hidden">
            <ArrowLeft className="size-5" aria-hidden />
            All customers
          </Link>
          {current && <Detail key={current.id} customer={current} />}
        </div>
      </div>
    </>
  )
}
