import { ExternalLink } from 'lucide-react'
import { useHref } from 'react-router-dom'

import { CustomerPage } from '@/components/CustomerPage'
import { Modal } from '@/components/ui'
import { approvedLines } from '@/lib/rules'
import { stageMeta } from '@/lib/stages'
import type { WorkOrder } from '@/types'

/** The customer's page in a phone, with what the shop sees changing beside it. */
export function PhonePreview({ wo, onClose }: { wo: WorkOrder; onClose: () => void }) {
  const href = useHref(`/estimate/${wo.portalToken}`)
  const used = wo.partLines.reduce((n, l) => n + l.quantity, 0)
  const facts: [string, string][] = [
    ['Column on the board', stageMeta(wo.stage).label],
    [
      'Estimate',
      wo.estimate.status === 'answered' ? `${approvedLines(wo).length} of ${wo.estimate.lines.length} approved` : wo.estimate.status === 'sent' ? 'Waiting for an answer' : 'Not sent yet',
    ],
    ['Parts taken from stock', String(used)],
    ...(wo.partOrders.length ? ([['Parts on order', String(wo.partOrders.length)]] as [string, string][]) : []),
    ['Invoice', wo.invoice ? (wo.invoice.status === 'paid' ? 'Paid' : 'Sent, not paid') : 'Not made yet'],
  ]
  return (
    <Modal title="The customer’s phone page" onClose={onClose} wide>
      <div className="-m-5 grid bg-lane md:grid-cols-[1fr_300px]">
        <div className="md:py-6">
          <div className="mx-auto bg-ink md:w-[396px] md:rounded-[2.2rem] md:p-2.5">
            <div data-phone className="h-[calc(100dvh-90px)] overflow-y-auto bg-floor md:h-[min(720px,calc(100dvh-150px))] md:rounded-[1.6rem]">
              <CustomerPage token={wo.portalToken} />
            </div>
          </div>
        </div>
        <aside className="hidden bg-white p-5 md:block" aria-live="polite">
          <h3 className="text-lg">What the shop sees</h3>
          <dl className="mt-3 grid gap-3">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt className="text-sm text-soft">{k}</dt>
                <dd className="text-lg font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-5 text-sm text-soft">Texts, emails and payments are simulated in this demo. Nothing leaves your browser.</p>
          <a href={href} target="_blank" rel="noreferrer" className="link mt-3 inline-flex min-h-11 items-center gap-2">
            Open in its own tab
            <ExternalLink className="size-4" aria-hidden />
          </a>
        </aside>
      </div>
    </Modal>
  )
}
