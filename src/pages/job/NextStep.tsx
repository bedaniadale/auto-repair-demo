import { Check, KeyRound, PackageCheck, Phone, Send, Smartphone } from 'lucide-react'
import { useState } from 'react'

import { Modal } from '@/components/ui'
import { SHOP } from '@/data/seed'
import { approvedLines, nothingToDo, pendingLines } from '@/lib/rules'
import { cn, computeTotals, estimateTotals, linePrice, money, whenInline } from '@/lib/utils'
import { tidy } from '@/lib/validate'
import { useCustomer, useShop } from '@/store/useShop'
import type { Decision, Invoice, WorkOrder } from '@/types'

function PhoneCallAnswer({ wo, onClose }: { wo: WorkOrder; onClose: () => void }) {
  const answer = useShop((s) => s.answerEstimate)
  const lines = pendingLines(wo)
  const [picks, setPicks] = useState<Record<string, Decision>>({})
  const approved = lines.filter((l) => picks[l.id] === 'approved')
  return (
    <Modal
      title="Record the answer from a call"
      onClose={onClose}
      footer={
        <button
          className="btn-main"
          disabled={lines.some((l) => !picks[l.id])}
          onClick={() => {
            answer(wo.id, picks, 'phone call')
            onClose()
          }}
        >
          Save answer, {money(estimateTotals(approved, wo).total)} approved
        </button>
      }
    >
      <ul className="grid gap-3">
        {lines.map((l) => (
          <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 last:border-0">
            <span>
              {l.title}
              <span className="num block text-sm text-soft">{money(linePrice(l))}</span>
            </span>
            <span role="group" aria-label={l.title} className="flex gap-2">
              {(['approved', 'declined'] as const).map((d) => (
                <button
                  key={d}
                  aria-pressed={picks[l.id] === d}
                  className={cn('btn px-3', picks[l.id] === d ? 'border-ink bg-ink text-white' : 'border-edge bg-white')}
                  onClick={() => setPicks({ ...picks, [l.id]: d })}
                >
                  {d === 'approved' ? 'Approved' : 'Declined'}
                </button>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </Modal>
  )
}

export function NextStep({ wo, openPhone, goTo }: { wo: WorkOrder; openPhone: () => void; goTo: (tab: string) => void }) {
  const customer = useCustomer(wo.customerId)
  const desk = useShop((s) => s.viewer === 'desk')
  const viewerName = useShop((s) => s.technicians.find((t) => t.id === s.viewer)?.name ?? SHOP.advisor)
  const moveStage = useShop((s) => s.moveStage)
  const sendEstimate = useShop((s) => s.sendEstimate)
  const receive = useShop((s) => s.receiveJobParts)
  const check = useShop((s) => s.recordQualityCheck)
  const pay = useShop((s) => s.markInvoicePaid)
  const [calling, setCalling] = useState(false)
  const [notes, setNotes] = useState('')
  const [method, setMethod] = useState<NonNullable<Invoice['paymentMethod']>>('card')

  const first = customer?.name.split(' ')[0] ?? 'the customer'
  const pending = pendingLines(wo)
  const unchecked = wo.intake.checklist.filter((c) => c.status === 'na').length
  const phone = (main = false) => (
    <button className={cn(main ? 'btn-main' : 'btn-plain', 'whitespace-normal')} onClick={openPhone}>
      <Smartphone className="size-5" aria-hidden />
      Open {first}’s phone page
    </button>
  )

  let title = ''
  let text = ''
  let actions = null

  if (wo.stage === 'closed') {
    title = 'Picked up'
    text = `Handed back ${whenInline(wo.closedAt)}.`
  } else if (wo.estimate.status === 'sent') {
    title = `Waiting for ${first}`
    text = `Sent ${whenInline(wo.estimate.sentAt)}. ${wo.estimate.viewedAt ? `${first} has opened it but not answered.` : `${first} has not opened it yet.`}`
    actions = (
      <>
        {phone(true)}
        {desk && (
          <button className="btn-plain" onClick={() => setCalling(true)}>
            <Phone className="size-5" aria-hidden />
            Record a phone answer
          </button>
        )}
      </>
    )
  } else if (pending.length) {
    title = 'Send the estimate'
    text = `${pending.length} ${pending.length === 1 ? 'job' : 'jobs'} for ${money(estimateTotals(pending, wo).total)}. ${first} can approve each one separately.`
    actions = desk ? (
      <button className="btn-main whitespace-normal" onClick={() => sendEstimate(wo.id)}>
        <Send className="size-5" aria-hidden />
        Send estimate to {first}
      </button>
    ) : (
      <p className="text-sm">The front desk sends estimates.</p>
    )
  } else if (wo.stage === 'intake') {
    title = 'Inspect the vehicle'
    text = wo.assignedTechIds.length ? 'Mark each item good, soon or now as you go.' : 'Choose a technician below, then start the inspection.'
    actions = (
      <button className="btn-main" disabled={!wo.assignedTechIds.length} onClick={() => moveStage(wo.id, 'diagnosis')}>
        Start inspection
      </button>
    )
  } else if (wo.stage === 'diagnosis') {
    title = unchecked ? 'Finish the inspection' : 'Write the estimate'
    text = unchecked ? `${unchecked} items not checked yet.` : 'Add the jobs you recommend from the findings.'
    actions = (
      <button className="btn-main" onClick={() => goTo(unchecked ? 'inspection' : 'estimate')}>
        {unchecked ? 'Go to the inspection' : 'Go to the estimate'}
      </button>
    )
  } else if (wo.stage === 'waiting_parts') {
    title = 'Waiting for parts'
    text = wo.partOrders.map((o) => `${o.quantity} × ${o.name}, due ${whenInline(o.expectedAt)}`).join('. ')
    actions = (
      <button className="btn-main" onClick={() => receive(wo.id)}>
        <PackageCheck className="size-5" aria-hidden />
        Parts have arrived
      </button>
    )
  } else if (wo.stage === 'in_progress') {
    const left = approvedLines(wo).filter((l) => !l.done).length
    title = left ? 'Do the approved work' : 'Ready for the final check'
    text = left ? `${left} ${left === 1 ? 'job' : 'jobs'} left. Tick each one off when it is done.` : 'All approved work is ticked off.'
    actions = (
      <button className="btn-main" disabled={left > 0} onClick={() => moveStage(wo.id, 'quality_check')}>
        Send to final check
      </button>
    )
  } else if (wo.stage === 'quality_check') {
    title = 'Road test and final check'
    text = 'Passing sends the invoice and tells the customer it is ready.'
    actions = (
      <>
        <label className="text-sm font-semibold">
          Notes from the road test
          <textarea className="field mt-1 font-normal" rows={2} maxLength={300} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Stops straight, no noise" />
        </label>
        <button className="btn-main" onClick={() => check(wo.id, true, viewerName, tidy(notes))}>
          <Check className="size-5" aria-hidden />
          Pass and send invoice
        </button>
        <button className="btn-plain" onClick={() => check(wo.id, false, viewerName, tidy(notes))}>
          Send back to repair
        </button>
      </>
    )
  } else if (wo.invoice?.status === 'sent') {
    title = 'Take payment'
    text = `${money(computeTotals(wo).total)} due on ${wo.invoice.number}. ${first} can pay by phone, or pay here.`
    actions = (
      <>
        {phone(true)}
        {desk && (
          <div className="flex gap-2">
            <select className="field w-auto min-w-0 flex-1" aria-label="Payment method" value={method} onChange={(e) => setMethod(e.target.value as typeof method)}>
              <option value="card">Card</option>
              <option value="cash">Cash</option>
              <option value="transfer">Transfer</option>
              <option value="check">Check</option>
            </select>
            <button className="btn-plain" onClick={() => pay(wo.id, method)}>
              Mark as paid
            </button>
          </div>
        )}
      </>
    )
  } else {
    title = 'Hand over the keys'
    text = nothingToDo(wo) ? `${first} declined the work, so there is nothing to pay.` : `${wo.invoice?.number} is paid.`
    actions = (
      <button className="btn-main" onClick={() => moveStage(wo.id, 'closed')}>
        <KeyRound className="size-5" aria-hidden />
        Mark as picked up
      </button>
    )
  }

  return (
    <section aria-label="Next step" className="rounded-lg border-2 border-ink bg-white p-4">
      <h2 className="text-2xl">{title}</h2>
      <p className="mt-1">{text}</p>
      {actions && <div className="mt-4 grid gap-2">{actions}</div>}
      {calling && <PhoneCallAnswer wo={wo} onClose={() => setCalling(false)} />}
    </section>
  )
}
