import { Check, CreditCard, Phone, Send, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { Mark } from '@/components/Layout'
import { FINDING_TONE, MeasureBar, Tag, VehiclePhoto, vehicleName } from '@/components/ui'
import { SHOP } from '@/data/seed'
import { photoUrl } from '@/data/photos'
import { stageMeta } from '@/lib/stages'
import { cn, computeTotals, estimateTotals, formatDate, linePrice, money, whenInline } from '@/lib/utils'
import { tidy } from '@/lib/validate'
import { useAsset, useCustomer, useShop } from '@/store/useShop'
import type { Decision, WorkOrder } from '@/types'

const SEVERITY = {
  now: { tone: 'now', text: 'Needs doing now' },
  soon: { tone: 'soon', text: 'Do it soon' },
  routine: { tone: 'plain', text: 'Routine service' },
} as const

function Answers({ wo }: { wo: WorkOrder }) {
  const answer = useShop((s) => s.answerEstimate)
  const [picks, setPicks] = useState<Record<string, Decision>>({})
  const lines = wo.estimate.lines.filter((l) => l.decision === 'pending')
  const approved = lines.filter((l) => picks[l.id] === 'approved')
  const left = lines.filter((l) => !picks[l.id]).length
  const totals = estimateTotals(approved, wo)

  return (
    <section>
      <h2 className="text-2xl">Choose what you want done</h2>
      <p className="mt-1 text-soft">Say yes or no to each job. We only do what you approve.</p>
      <ul className="mt-4 grid gap-3">
        {lines.map((l) => {
          const pick = picks[l.id]
          const sev = SEVERITY[l.severity]
          const finding = wo.intake.checklist.find((c) => c.key === l.findingKey)
          return (
            <li key={l.id} className={cn('panel p-4', pick === 'approved' && 'border-good outline outline-good', pick === 'declined' && 'bg-floor')}>
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-lg">{l.title}</h3>
                <span className="num font-head text-lg font-bold">{money(linePrice(l))}</span>
              </div>
              <Tag tone={sev.tone} className="mt-1.5">
                {sev.text}
              </Tag>
              <p className="mt-2">{l.why}</p>
              {finding?.measure && (
                <div className="mt-3">
                  <MeasureBar item={finding} />
                </div>
              )}
              {finding?.photo && <img src={photoUrl(finding.photo)} alt={`${finding.label} on your vehicle`} className="mt-3 w-full rounded-md" />}
              <div role="group" aria-label={l.title} className="mt-4 grid grid-cols-2 gap-2">
                <button
                  aria-pressed={pick === 'approved'}
                  className={cn('btn', pick === 'approved' ? 'border-good bg-good text-white' : 'border-edge bg-white hover:bg-good-soft')}
                  onClick={() => setPicks({ ...picks, [l.id]: 'approved' })}
                >
                  <Check className="size-5" aria-hidden />
                  Approve
                </button>
                <button
                  aria-pressed={pick === 'declined'}
                  className={cn('btn', pick === 'declined' ? 'border-ink bg-ink text-white' : 'border-edge bg-white hover:bg-floor')}
                  onClick={() => setPicks({ ...picks, [l.id]: 'declined' })}
                >
                  <X className="size-5" aria-hidden />
                  Not now
                </button>
              </div>
            </li>
          )
        })}
      </ul>
      <div className="sticky bottom-0 -mx-4 mt-4 border-t border-line bg-white p-4">
        <dl className="num grid grid-cols-[1fr_auto] gap-x-4 text-sm text-soft">
          <dt>Shop supplies and tax</dt>
          <dd className="text-right">{money(totals.shopSupplies + totals.taxAmount)}</dd>
          <dt className="text-lg font-semibold text-ink">Total you approve</dt>
          <dd className="text-right text-lg font-semibold text-ink">{money(totals.total)}</dd>
        </dl>
        <button className="btn-main mt-3 w-full" disabled={left > 0} onClick={() => answer(wo.id, picks, 'phone page')}>
          {left
            ? `${left} ${left === 1 ? 'job' : 'jobs'} left to answer`
            : approved.length
              ? `Approve ${approved.length} ${approved.length === 1 ? 'job' : 'jobs'} for ${money(totals.total)}`
              : 'Decline all the work'}
        </button>
      </div>
    </section>
  )
}

function Bill({ wo }: { wo: WorkOrder }) {
  const pay = useShop((s) => s.markInvoicePaid)
  const t = computeTotals(wo)
  const inv = wo.invoice
  const lines = wo.estimate.lines.filter((l) => l.decision === 'approved')
  if (!lines.length) return null
  return (
    <section className="panel p-4">
      <h2 className="text-xl">{inv ? `Invoice ${inv.number}` : 'Work you approved'}</h2>
      <dl className="num mt-3 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5">
        {lines.map((l) => (
          <div key={l.id} className="contents">
            <dt>{l.title}</dt>
            <dd className="text-right">{money(linePrice(l))}</dd>
          </div>
        ))}
        {t.discountAmount > 0 && (
          <div className="contents">
            <dt>Discount</dt>
            <dd className="text-right">-{money(t.discountAmount)}</dd>
          </div>
        )}
        <dt className="text-soft">Shop supplies and tax</dt>
        <dd className="text-right text-soft">{money(t.shopSupplies + t.taxAmount)}</dd>
        <dt className="border-t border-line pt-2 text-lg font-semibold">Total</dt>
        <dd className="border-t border-line pt-2 text-right text-lg font-semibold">{money(t.total)}</dd>
      </dl>
      {inv?.status === 'sent' && (
        <>
          <p className="mt-4 flex items-center gap-2 rounded-md bg-floor px-3 py-2.5">
            <CreditCard className="size-5" aria-hidden />
            Demo card ending 4242
          </p>
          <button className="btn-main mt-2 w-full" onClick={() => pay(wo.id, 'card')}>
            Pay {money(t.total)}
          </button>
          <p className="mt-2 text-center text-sm text-soft">Payments are simulated here. No money moves.</p>
        </>
      )}
      {inv?.status === 'paid' && (
        <p className="mt-4 flex items-center gap-2 rounded-md bg-good-soft px-3 py-2.5 font-semibold text-good">
          <Check className="size-5" aria-hidden />
          Paid {formatDate(inv.paidAt)}. Thank you.
        </p>
      )}
    </section>
  )
}

/** What the customer opens from the text message. Also shown inside the job as a phone preview. */
export function CustomerPage({ token }: { token?: string }) {
  const params = useParams()
  const wo = useShop((s) => s.workOrders.find((w) => w.portalToken === (token ?? params.token)))
  const asset = useAsset(wo?.assetId)
  const customer = useCustomer(wo?.customerId)
  const viewed = useShop((s) => s.markEstimateViewed)
  const reply = useShop((s) => s.customerReply)
  const [text, setText] = useState('')
  const top = useRef<HTMLDivElement>(null)
  const id = wo?.id
  const sent = wo?.estimate.status === 'sent'
  const state = `${wo?.stage}${sent}${wo?.invoice?.status}`
  const shown = useRef(state)

  useEffect(() => {
    if (id && sent) viewed(id)
  }, [id, sent, viewed])

  // After approving or paying, show the new headline rather than the old scroll position.
  useEffect(() => {
    if (shown.current === state) return
    shown.current = state
    top.current?.scrollIntoView({ block: 'start' })
  }, [state])

  if (!wo) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-2xl">This link does not match a repair</h1>
        <p className="mt-2">Check the link in your message, or call {SHOP.phone}.</p>
        <Link to="/" className="btn-plain mt-4">
          Back to the shop
        </Link>
      </div>
    )
  }

  const meta = stageMeta(wo.stage)
  const paid = wo.invoice?.status === 'paid'
  const headline = sent ? 'Your estimate is ready' : wo.stage === 'ready_pickup' && paid ? 'Paid and ready for pickup' : meta.customerHeadline
  const body = sent
    ? 'We have looked over your vehicle. Here is what we found and what it costs.'
    : wo.stage === 'ready_pickup' && paid
      ? 'Your keys are waiting at the front desk.'
      : meta.customerBody
  const findings = wo.intake.checklist.filter((c) => c.status !== 'na')

  return (
    <div ref={top} className="mx-auto min-h-full max-w-md bg-floor">
      <header className="flex items-center gap-2 border-b border-line bg-white px-4 py-2">
        <Mark className="size-7" />
        <span className="font-head text-lg font-bold">{SHOP.name}</span>
        <a href={`tel:${SHOP.phone.replace(/\D/g, '')}`} className="btn-quiet ml-auto">
          <Phone className="size-4" aria-hidden />
          Call us
        </a>
      </header>
      <VehiclePhoto asset={asset} className="aspect-[16/9] w-full" />
      <div className="grid gap-5 px-4 pt-4 pb-6">
        <div>
          <p className="text-soft">{vehicleName(asset)}</p>
          <h1 className="text-3xl">{headline}</h1>
          <p className="mt-1">
            Hi {customer?.name.split(' ')[0]}. {body}
          </p>
          {wo.stage !== 'closed' && wo.stage !== 'ready_pickup' && (
            <p className="mt-2 font-semibold">We plan to have it ready {whenInline(wo.promisedAt)}.</p>
          )}
        </div>

        {sent ? <Answers key={wo.estimate.sentAt} wo={wo} /> : <Bill wo={wo} />}

        {findings.length > 0 && (
          <details className="panel" open={!sent}>
            <summary className="min-h-11 px-4 py-3 font-head text-lg font-semibold">What we checked</summary>
            <ul className="border-t border-line px-4">
              {findings.map((c) => (
                <li key={c.key} className="flex items-start justify-between gap-3 border-b border-line py-2.5 last:border-0">
                  <span>
                    {c.label}
                    {c.note && <span className="block text-sm text-soft">{c.note}</span>}
                  </span>
                  <Tag tone={FINDING_TONE[c.status]}>{{ ok: 'Good', attention: 'Soon', fail: 'Now', na: '' }[c.status]}</Tag>
                </li>
              ))}
            </ul>
          </details>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!tidy(text)) return
            reply(wo.id, tidy(text))
            setText('')
          }}
        >
          <h2 className="text-lg">Ask the shop</h2>
          {wo.notifications
            .filter((n) => n.direction === 'in' && n.subject === 'Reply')
            .slice(-2)
            .map((n) => (
              <p key={n.id} className="mt-2 ml-8 rounded-lg bg-white px-3 py-2">
                {n.body}
                <span className="block text-sm text-soft">Sent {whenInline(n.sentAt)}</span>
              </p>
            ))}
          <div className="mt-2 flex gap-2">
            <input className="field" maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a message" aria-label="Message to the shop" />
            <button className="btn-plain" disabled={!text.trim()} aria-label="Send message">
              <Send className="size-5" />
            </button>
          </div>
        </form>
        <p className="text-sm text-soft">
          {SHOP.name}, {SHOP.addressLine1}, {SHOP.addressLine2}. This is a demo shop.
        </p>
      </div>
    </div>
  )
}
