import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { Field, Form } from '@/components/Form'
import { Avatar, Modal, PageHead, VehiclePhoto, vehicleName } from '@/components/ui'
import { stageMeta } from '@/lib/stages'
import { cn, money, whenInline } from '@/lib/utils'
import { number, required, type Rule } from '@/lib/validate'
import { useShop } from '@/store/useShop'
import type { Technician } from '@/types'

const COLORS = ['#1f5f8b', '#6b4aa0', '#23704a', '#8a5a12', '#a23a5e', '#3d5a66']

const RULES: Record<string, Rule> = {
  name: required('their name', 40),
  specialty: required('what they are best at', 50),
  rate: number(1, 500, { decimals: 2 }),
  capacity: number(1, 80),
}

function TechForm({ tech, onClose }: { tech?: Technician; onClose: () => void }) {
  const add = useShop((s) => s.addTechnician)
  const update = useShop((s) => s.updateTechnician)
  const count = useShop((s) => s.technicians.length)
  return (
    <Modal
      title={tech ? `Edit ${tech.name}` : 'Add a technician'}
      onClose={onClose}
      footer={
        <button form="tech-form" className="btn-main">
          Save
        </button>
      }
    >
      <Form
        id="tech-form"
        className="grid gap-4 sm:grid-cols-2"
        rules={RULES}
        onValid={(f) => {
          const next = {
            name: f.name!,
            specialty: f.specialty!,
            hourlyRate: Number(f.rate),
            weeklyCapacity: Number(f.capacity),
            active: tech ? f.active === 'on' : true,
          }
          if (tech) update(tech.id, next)
          else add({ ...next, color: COLORS[count % COLORS.length]! })
          onClose()
        }}
      >
        <Field label="Name">
          <input className="field" name="name" defaultValue={tech?.name} />
        </Field>
        <Field label="Best at">
          <input className="field" name="specialty" defaultValue={tech?.specialty} />
        </Field>
        <Field label="Labor rate per hour" hint="New estimate lines use this rate.">
          <input className="field" name="rate" type="number" min={1} max={500} step="any" defaultValue={tech?.hourlyRate ?? 145} />
        </Field>
        <Field label="Hours a week">
          <input className="field" name="capacity" type="number" min={1} max={80} defaultValue={tech?.weeklyCapacity ?? 40} />
        </Field>
        {tech && (
          <label className="flex min-h-11 items-center gap-3 sm:col-span-2">
            <input type="checkbox" name="active" defaultChecked={tech.active} className="size-6 accent-good" />
            Available for new jobs
          </label>
        )}
      </Form>
    </Modal>
  )
}

export default function Technicians() {
  const technicians = useShop((s) => s.technicians)
  const workOrders = useShop((s) => s.workOrders)
  const assets = useShop((s) => s.assets)
  const desk = useShop((s) => s.viewer === 'desk')
  const [editing, setEditing] = useState<Technician | 'new' | null>(null)

  return (
    <>
      <PageHead title="Team" note="Who is working on what, and who has room for the next vehicle.">
        {desk && (
          <button className="btn-main" onClick={() => setEditing('new')}>
            <Plus className="size-5" aria-hidden />
            Add a technician
          </button>
        )}
      </PageHead>
      <ul className="grid grid-cols-1 gap-4">
        {technicians.map((t) => {
          const jobs = workOrders
            .filter((w) => w.assignedTechIds.includes(t.id) && w.stage !== 'closed' && w.stage !== 'ready_pickup')
            .sort((a, b) => a.promisedAt.localeCompare(b.promisedAt))
          // Only unfinished work on jobs this person leads counts against their week.
          const hours = jobs
            .filter((w) => w.assignedTechIds[0] === t.id)
            .flatMap((w) => w.estimate.lines)
            .filter((l) => l.decision !== 'declined' && !l.done)
            .reduce((n, l) => n + l.laborHours, 0)
          const free = Math.max(0, t.weeklyCapacity - hours)
          return (
            <li key={t.id} className={cn('panel grid grid-cols-1 gap-x-6 gap-y-4 p-4 lg:grid-cols-[250px_200px_1fr_auto]', !t.active && 'bg-floor')}>
              <div className="flex items-start gap-3">
                <Avatar tech={t} className="size-11 text-base" />
                <div>
                  <h2 className="text-xl">{t.name}</h2>
                  <p className="text-soft">{t.specialty}</p>
                  {desk && <p className="num text-sm text-soft">{money(t.hourlyRate)} an hour</p>}
                </div>
              </div>
              <div>
                <p className="num">
                  <strong className="font-semibold">{t.active ? `${Math.round(free * 10) / 10} hours free` : 'Not available'}</strong>
                </p>
                <div className="mt-1.5 h-2.5 rounded-full bg-lane">
                  <div className="h-2.5 rounded-full bg-ink" style={{ width: `${Math.min(100, (hours / t.weeklyCapacity) * 100)}%` }} />
                </div>
                <p className="num mt-1 text-sm text-soft">
                  {Math.round(hours * 10) / 10} of {t.weeklyCapacity} hours planned
                </p>
              </div>
              <ul className="grid grid-cols-1 content-start gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                {jobs.map((w) => {
                  const asset = assets.find((a) => a.id === w.assetId)
                  return (
                    <li key={w.id}>
                      <Link to={`/jobs/${w.id}`} className="flex items-center gap-3 rounded-md border border-line bg-white pr-2 hover:border-edge">
                        <VehiclePhoto asset={asset} className="h-15 w-24 shrink-0 rounded-l-md" />
                        <span className="min-w-0 py-1">
                          <span className="block truncate font-semibold">{vehicleName(asset)}</span>
                          <span className="block truncate text-sm text-soft">
                            {stageMeta(w.stage).label}, due {whenInline(w.promisedAt)}
                          </span>
                        </span>
                      </Link>
                    </li>
                  )
                })}
                {!jobs.length && <li className="py-2 text-soft">No open jobs. Assign one from the job page.</li>}
              </ul>
              {desk && (
                <button className="btn-plain self-start justify-self-start" onClick={() => setEditing(t)}>
                  Edit<span className="sr-only"> {t.name}</span>
                </button>
              )}
            </li>
          )
        })}
      </ul>
      {editing && <TechForm tech={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </>
  )
}
