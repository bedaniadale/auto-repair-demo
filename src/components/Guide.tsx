import { Check, X } from 'lucide-react'
import { Link } from 'react-router-dom'

import { GUIDE_JOB_ID } from '@/data/seed'
import { cn } from '@/lib/utils'
import { useShop, useWorkOrder } from '@/store/useShop'

/** Three steps through the main flow, ticked off as they happen. */
export function Guide() {
  const open = useShop((s) => s.guideOpen)
  const setOpen = useShop((s) => s.setGuideOpen)
  const wo = useWorkOrder(GUIDE_JOB_ID)
  if (!open || !wo) return null

  const steps = [
    { text: 'Open the Subaru Outback and send its estimate', done: wo.estimate.status !== 'draft' || !!wo.estimate.answeredAt },
    { text: 'Open the customer’s phone page and approve the work', done: !!wo.estimate.answeredAt },
    { text: 'Finish the job, then pay the invoice', done: wo.invoice?.status === 'paid' },
  ]
  const current = steps.findIndex((s) => !s.done)

  return (
    <section aria-label="Try this first" className="no-print border-b border-line bg-white">
      <div className="mx-auto flex max-w-[1600px] items-center gap-x-6 px-4 py-1 md:px-6">
        <h2 className="hidden shrink-0 text-base md:block">{current < 0 ? 'That is the whole job, start to finish' : 'Try this first'}</h2>
        <ol className="flex min-w-0 flex-1 flex-wrap gap-x-6">
          {steps.map((s, i) => (
            <li
              key={s.text}
              className={cn('items-center gap-2 text-sm', i === current || (current < 0 && i === 2) ? 'flex' : 'hidden xl:flex', s.done && 'text-soft')}
            >
              <span
                className={cn(
                  'grid size-6 shrink-0 place-items-center rounded-full text-sm font-semibold',
                  s.done ? 'bg-good-soft text-good' : i === current ? 'bg-signal text-white' : 'bg-lane text-ink',
                )}
              >
                {s.done ? <Check className="size-4" aria-label="Done" /> : i + 1}
              </span>
              {i === current ? (
                <Link to={`/jobs/${GUIDE_JOB_ID}`} className="link py-2">
                  {s.text}
                </Link>
              ) : (
                <span className="py-2">{s.text}</span>
              )}
            </li>
          ))}
        </ol>
        <button className="btn-quiet w-11 shrink-0 px-0" onClick={() => setOpen(false)} aria-label="Close the guide">
          <X className="size-4" />
        </button>
      </div>
    </section>
  )
}
