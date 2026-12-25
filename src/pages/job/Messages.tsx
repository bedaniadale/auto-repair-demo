import { useState } from 'react'

import { Field, Form } from '@/components/Form'
import { cn, whenInline } from '@/lib/utils'
import { required } from '@/lib/validate'
import { useCustomer, useShop } from '@/store/useShop'
import type { WorkOrder } from '@/types'

const RULES = { body: required('a message', 500) }

export function Messages({ wo }: { wo: WorkOrder }) {
  const customer = useCustomer(wo.customerId)
  const send = useShop((s) => s.sendNotification)
  const [body, setBody] = useState('')
  const [channel, setChannel] = useState<'sms' | 'email'>(customer?.preferredContact === 'email' && customer.email ? 'email' : 'sms')
  const first = customer?.name.split(' ')[0]
  const quick = [`Hi ${first}, quick question about your vehicle. Can you call us when you have a minute?`, `Hi ${first}, we are running a little behind today. We will text you a new time soon.`]

  return (
    <div className="p-4">
      <ol className="grid gap-3">
        {wo.notifications.map((n) => {
          const incoming = n.direction === 'in'
          return (
            <li key={n.id} className={cn('max-w-[min(34rem,88%)] rounded-lg px-4 py-2.5', incoming ? 'bg-signal-soft' : 'ml-auto bg-floor')}>
              <p>{n.body}</p>
              <p className="mt-1 text-sm text-soft">
                {incoming ? customer?.name : n.automatic ? 'Sent automatically' : 'Sent by the front desk'}, {n.channel === 'email' ? 'email' : 'text'},{' '}
                {whenInline(n.sentAt)}
              </p>
            </li>
          )
        })}
      </ol>
      <Form
        className="mt-5 border-t border-line pt-4"
        rules={RULES}
        onValid={(f) => {
          send(wo.id, { channel, subject: `About your vehicle (${wo.number})`, body: f.body! })
          setBody('')
        }}
      >
        <Field label={`Message to ${customer?.name}`}>
          <textarea className="field" name="body" rows={3} value={body} onChange={(e) => setBody(e.target.value)} />
        </Field>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {['Ask for a call', 'Running late'].map((label, i) => (
            <button key={label} type="button" className="btn-quiet border-line text-sm" onClick={() => setBody(quick[i]!)}>
              {label}
            </button>
          ))}
          <select className="field ml-auto w-auto max-w-full min-w-0" aria-label="Send by" value={channel} onChange={(e) => setChannel(e.target.value as typeof channel)}>
            <option value="sms">Text {customer?.phone}</option>
            {customer?.email && <option value="email">Email {customer.email}</option>}
          </select>
          <button className="btn-main">Send message</button>
        </div>
        <p className="mt-2 text-sm text-soft">Messages are simulated in this demo. Nobody is contacted.</p>
      </Form>
    </div>
  )
}
