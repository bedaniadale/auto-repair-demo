import { Camera } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import { Field, Form } from '@/components/Form'
import { PageHead, vehicleName } from '@/components/ui'
import { photoUrl } from '@/data/photos'
import { SHOP } from '@/data/seed'
import { DEFAULT_CHECKLIST, PRIORITIES } from '@/lib/stages'
import { cn, fileToDownscaledDataUrl, toLocalInput } from '@/lib/utils'
import { email, number, optional, phone, promiseProblem, required, year, type Rule, type Values } from '@/lib/validate'
import { useShop } from '@/store/useShop'
import type { Customer, Priority } from '@/types'

function Section({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="panel p-4 md:p-6">
      <h2 className="mb-4 text-xl">
        {n}. {title}
      </h2>
      {children}
    </section>
  )
}

const RULES: Record<string, Rule> = {
  name: required('the customer’s name', 60),
  phone,
  email,
  year,
  make: required('the make, such as Honda', 30),
  model: required('the model, such as Civic', 40),
  color: required('the color', 20),
  plate: optional(10),
  vin: { max: 17, check: (v) => (/^[a-z0-9]{0,17}$/i.test(v) ? null : 'A VIN has letters and numbers only, up to 17.') },
  mileage: number(0, 999_999),
  title: required('a short title for the board', 60),
  reported: required('what the customer told you', 500),
  promised: { check: promiseProblem },
  left: optional(100),
}

const tomorrowAtFour = () => {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  d.setHours(16, 0, 0, 0)
  return toLocalInput(d)
}

export default function Intake() {
  const customers = useShop((s) => s.customers)
  const assets = useShop((s) => s.assets)
  const technicians = useShop((s) => s.technicians)
  const create = useShop((s) => s.createWorkOrder)
  const pushToast = useShop((s) => s.pushToast)
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [customerId, setCustomerId] = useState(params.get('customer') ?? 'new')
  const theirs = assets.filter((a) => a.customerId === customerId)
  const [assetId, setAssetId] = useState(params.get('vehicle') ?? theirs[0]?.id ?? 'new')
  const [photo, setPhoto] = useState<string>()
  const [fuel, setFuel] = useState(50)
  const asset = theirs.find((a) => a.id === assetId)
  const shownPhoto = photo ?? asset?.photo

  const submit = (values: Values) => {
    const get = (k: string) => values[k] ?? ''
    const known = customers.find((c) => c.id === customerId)
    const wo = create({
      customer: known
        ? { existingId: known.id, ...known }
        : {
            name: get('name'),
            phone: get('phone'),
            email: get('email'),
            address: '',
            preferredContact: get('contact') as Customer['preferredContact'],
          },
      asset: asset
        ? { ...asset, existingId: asset.id, mileage: Number(get('mileage')) }
        : {
            year: get('year'),
            make: get('make'),
            model: get('model'),
            color: get('color'),
            plate: get('plate'),
            serial: get('vin'),
            mileage: Number(get('mileage')),
            photo,
          },
      workOrder: {
        title: get('title'),
        priority: get('priority') as Priority,
        promisedAt: new Date(get('promised')).toISOString(),
        reportedIssues: get('reported'),
        inspectionNotes: '',
        itemsLeftWithUnit: get('left'),
        fuelLevel: fuel,
        receivedBy: SHOP.advisor,
        checklist: DEFAULT_CHECKLIST.map((c) => ({ ...c, status: 'na' as const })),
        photos: [],
        assignedTechIds: get('tech') ? [get('tech')] : [],
      },
    })
    navigate(`/jobs/${wo.id}`)
  }

  return (
    <Form rules={RULES} onValid={submit} className="mx-auto max-w-4xl">
      <PageHead title="Check in a vehicle" note="It goes on the board as soon as you save it." />
      <div className="grid grid-cols-1 gap-4">
        <Section n={1} title="Whose vehicle is it?">
          <Field label="Customer">
            <select
              className="field"
              value={customerId}
              onChange={(e) => {
                setCustomerId(e.target.value)
                setAssetId(assets.find((a) => a.customerId === e.target.value)?.id ?? 'new')
              }}
            >
              <option value="new">New customer</option>
              {[...customers]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}, {c.phone}
                  </option>
                ))}
            </select>
          </Field>
          {customerId === 'new' && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Name">
                <input className="field" name="name" autoComplete="off" />
              </Field>
              <Field label="Phone">
                <input className="field" name="phone" type="tel" autoComplete="off" />
              </Field>
              <Field label="Email (optional)">
                <input className="field" name="email" type="email" autoComplete="off" />
              </Field>
              <Field label="Best way to reach them">
                <select className="field" name="contact">
                  <option value="sms">Text</option>
                  <option value="email">Email</option>
                  <option value="phone">Phone call</option>
                </select>
              </Field>
            </div>
          )}
        </Section>

        <Section n={2} title="Which vehicle?">
          <div className="grid gap-5 md:grid-cols-[260px_1fr]">
            <label
              className={cn(
                'relative grid aspect-[16/10] cursor-pointer place-items-center self-start overflow-hidden rounded-md border-2 border-dashed border-edge bg-floor text-center has-focus-visible:outline-3',
                shownPhoto && 'border-solid border-line',
              )}
            >
              {shownPhoto && <img src={photoUrl(shownPhoto)} alt="" className="absolute inset-0 size-full object-cover" />}
              <span className={cn('relative flex items-center gap-2 px-3 py-2 font-semibold', shownPhoto && 'mb-2 self-end rounded-md bg-white/95')}>
                <Camera className="size-5" aria-hidden />
                {shownPhoto ? 'Change photo' : 'Add a photo'}
              </span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  try {
                    setPhoto(await fileToDownscaledDataUrl(file))
                  } catch {
                    pushToast('error', 'That file could not be read. Try a JPG or PNG photo.')
                  }
                }}
              />
            </label>
            <div className="grid content-start gap-4 sm:grid-cols-2">
              {customerId !== 'new' && (
                <Field label="Vehicle" className="sm:col-span-2">
                  <select className="field" value={assetId} onChange={(e) => setAssetId(e.target.value)}>
                    {theirs.map((a) => (
                      <option key={a.id} value={a.id}>
                        {vehicleName(a)}
                        {a.color && `, ${a.color.toLowerCase()}`}
                      </option>
                    ))}
                    <option value="new">Another vehicle</option>
                  </select>
                </Field>
              )}
              {!asset && (
                <>
                  <Field label="Year">
                    <input className="field" name="year" inputMode="numeric" />
                  </Field>
                  <Field label="Make">
                    <input className="field" name="make" />
                  </Field>
                  <Field label="Model">
                    <input className="field" name="model" />
                  </Field>
                  <Field label="Color">
                    <input className="field" name="color" />
                  </Field>
                  <Field label="Plate (optional)">
                    <input className="field" name="plate" />
                  </Field>
                  <Field label="VIN (optional)">
                    <input className="field" name="vin" />
                  </Field>
                </>
              )}
              <Field label="Mileage today">
                <input key={asset?.id ?? 'new'} className="field" name="mileage" type="number" defaultValue={asset?.mileage} />
              </Field>
              <Field label={`Fuel, ${fuel}%`}>
                <input className="h-11 w-full accent-signal" type="range" min={0} max={100} step={5} value={fuel} onChange={(e) => setFuel(Number(e.target.value))} />
              </Field>
            </div>
          </div>
        </Section>

        <Section n={3} title="What does it need?">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Short title for the board" className="sm:col-span-2">
              <input className="field" name="title" placeholder="Squeaks when braking" />
            </Field>
            <Field label="In the customer’s words" className="sm:col-span-2">
              <textarea className="field" name="reported" rows={3} placeholder="When it happens, how long it has been going on" />
            </Field>
            <Field label="Promised for">
              <input className="field" name="promised" type="datetime-local" defaultValue={tomorrowAtFour()} />
            </Field>
            <Field label="Technician">
              <select className="field" name="tech">
                <option value="">Choose later</option>
                {technicians
                  .filter((t) => t.active)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}, {t.specialty.toLowerCase()}
                    </option>
                  ))}
              </select>
            </Field>
            <Field label="Priority">
              <select className="field" name="priority" defaultValue="normal">
                {PRIORITIES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Left inside (optional)">
              <input className="field" name="left" placeholder="Child seat, garage remote" />
            </Field>
          </div>
        </Section>
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className="btn-plain" onClick={() => navigate(-1)}>
            Cancel
          </button>
          <button className="btn-main">Check in vehicle</button>
        </div>
      </div>
    </Form>
  )
}
