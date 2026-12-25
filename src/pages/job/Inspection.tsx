import { Camera, Plus } from 'lucide-react'
import { useState } from 'react'

import { FindingTag, MeasureBar } from '@/components/ui'
import { photoUrl } from '@/data/photos'
import { JOB_LIBRARY } from '@/data/jobLibrary'
import { FINDING_LABEL } from '@/lib/stages'
import { cn, fileToDownscaledDataUrl } from '@/lib/utils'
import { tidy } from '@/lib/validate'
import { useShop } from '@/store/useShop'
import type { InspectionItem, WorkOrder } from '@/types'
import { useAddLibraryJob } from './useAddLibraryJob'

const CHOICES = [
  { status: 'ok', on: 'border-good bg-good text-white' },
  { status: 'attention', on: 'border-[#ffc53d] bg-[#ffc53d] text-ink' },
  { status: 'fail', on: 'border-now bg-now text-white' },
] as const

function Row({ wo, item, locked }: { wo: WorkOrder; item: InspectionItem; locked: boolean }) {
  const setFinding = useShop((s) => s.setFinding)
  const pushToast = useShop((s) => s.pushToast)
  const addJob = useAddLibraryJob(wo)
  const [note, setNote] = useState(item.note ?? '')
  const flagged = item.status === 'attention' || item.status === 'fail'
  const covered = wo.estimate.lines.some((l) => l.findingKey === item.key)
  const suggestions = flagged && !covered && !locked ? JOB_LIBRARY.filter((j) => j.findingKey === item.key).slice(0, 3) : []

  return (
    <li className="border-b border-line px-4 py-3 last:border-0">
      <div className="grid items-center gap-x-5 gap-y-2 md:grid-cols-[170px_1fr_auto]">
        <h3 className="text-lg font-semibold">{item.label}</h3>
        <div className="grid gap-2">
          {locked ? (
            item.note && <p>{item.note}</p>
          ) : (
            <input
              className={cn('min-h-10 w-full min-w-0 rounded-md border bg-white px-2', flagged ? 'border-edge' : 'border-line')}
              value={note}
              placeholder={flagged ? 'What did you find?' : 'Note (optional)'}
              aria-label={`Note for ${item.label}`}
              onChange={(e) => setNote(e.target.value)}
              maxLength={200}
              onBlur={() => {
                const clean = tidy(note)
                setNote(clean)
                if (clean !== (item.note ?? '')) setFinding(wo.id, item.key, { note: clean || undefined })
              }}
            />
          )}
          <MeasureBar item={item} />
        </div>
        {locked ? (
          <FindingTag status={item.status} />
        ) : (
          <div className="flex items-center gap-1.5">
            <div role="group" aria-label={`${item.label} condition`} className="flex gap-1.5">
              {CHOICES.map((c) => (
                <button
                  key={c.status}
                  aria-pressed={item.status === c.status}
                  onClick={() => setFinding(wo.id, item.key, { status: c.status })}
                  className={cn('min-h-10 rounded-md border px-3 font-semibold', item.status === c.status ? c.on : 'border-edge bg-white hover:bg-floor')}
                >
                  {FINDING_LABEL[c.status]}
                </button>
              ))}
            </div>
            <label className="grid size-10 cursor-pointer place-items-center rounded-md border border-edge hover:bg-floor has-focus-visible:outline-3">
              <Camera className="size-5" aria-hidden />
              <span className="sr-only">Add a photo of {item.label}</span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  try {
                    setFinding(wo.id, item.key, { photo: await fileToDownscaledDataUrl(file) })
                  } catch {
                    pushToast('error', 'That file could not be read. Try a JPG or PNG photo.')
                  }
                }}
              />
            </label>
          </div>
        )}
      </div>
      {item.photo && <img src={photoUrl(item.photo)} alt={`${item.label} finding`} className="mt-3 max-h-56 rounded-md" />}
      {suggestions.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-2 md:pl-[190px]">
          <span className="text-sm text-soft">Add to estimate:</span>
          {suggestions.map((j) => (
            <button key={j.id} className="btn min-h-10 border-edge bg-white px-3 py-1 text-sm hover:bg-floor" onClick={() => addJob(j)}>
              <Plus className="size-4" aria-hidden />
              {j.title}
            </button>
          ))}
        </div>
      )}
    </li>
  )
}

export function Inspection({ wo }: { wo: WorkOrder }) {
  const setFinding = useShop((s) => s.setFinding)
  const locked = !!wo.invoice || wo.stage === 'closed'
  const unchecked = wo.intake.checklist.filter((c) => c.status === 'na')
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <p className="max-w-[60ch]">
          <span className="font-semibold">Customer says:</span> {wo.intake.reportedIssues}
        </p>
        {!locked && unchecked.length > 0 && (
          <button className="btn-plain" onClick={() => unchecked.forEach((c) => setFinding(wo.id, c.key, { status: 'ok' }))}>
            Mark the other {unchecked.length} good
          </button>
        )}
      </div>
      <ul>
        {wo.intake.checklist.map((c) => (
          <Row key={c.key} wo={wo} item={c} locked={locked} />
        ))}
      </ul>
    </>
  )
}
