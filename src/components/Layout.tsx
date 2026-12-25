import { FileText, KanbanSquare, Package, RotateCcw, Users, Wrench } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'

import { Guide } from '@/components/Guide'
import { Modal } from '@/components/ui'
import { SHOP } from '@/data/seed'
import { cn } from '@/lib/utils'
import { useShop } from '@/store/useShop'

const NAV = [
  { to: '/', label: 'Job board', icon: KanbanSquare, deskOnly: false },
  { to: '/customers', label: 'Customers', icon: Users, deskOnly: true },
  { to: '/parts', label: 'Parts', icon: Package, deskOnly: false },
  { to: '/technicians', label: 'Team', icon: Wrench, deskOnly: false },
  { to: '/invoices', label: 'Invoices', icon: FileText, deskOnly: true },
]

export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <path className="fill-signal" d="M9 2.5h14L30 16l-7 13.5H9L2 16z" />
      <circle cx="16" cy="16" r="6.2" fill="#fff" />
    </svg>
  )
}

export function Layout() {
  const technicians = useShop((s) => s.technicians)
  const viewer = useShop((s) => s.viewer)
  const setViewer = useShop((s) => s.setViewer)
  const reset = useShop((s) => s.resetDemoData)
  const [confirming, setConfirming] = useState(false)
  const navigate = useNavigate()
  const nav = NAV.filter((n) => viewer === 'desk' || !n.deskOnly)

  return (
    <div className="min-h-dvh pb-20 lg:pb-0">
      <header className="no-print sticky top-0 z-30 border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-[1600px] items-center gap-3 px-4 md:px-6 xl:gap-8">
          <Link to="/" className="flex items-center gap-2 rounded-md">
            <Mark className="size-8" />
            <span className="font-head text-xl font-bold whitespace-nowrap max-[380px]:sr-only">TorqueDesk</span>
          </Link>
          <nav aria-label="Main" className="hidden h-full lg:flex">
            {nav.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex items-center border-b-4 px-3 whitespace-nowrap pt-1 font-semibold lg:px-4',
                    isActive ? 'border-signal text-ink' : 'border-transparent text-soft hover:text-ink',
                  )
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <label className="flex items-center gap-2">
              <span className="hidden text-sm text-soft xl:inline">Working as</span>
              <select
                className="field w-auto max-w-44 font-semibold md:max-w-64"
                value={viewer}
                aria-label="Working as"
                onChange={(e) => {
                  setViewer(e.target.value)
                  navigate('/')
                }}
              >
                <option value="desk">{SHOP.advisor}, front desk</option>
                {technicians
                  .filter((t) => t.active)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}, technician
                    </option>
                  ))}
              </select>
            </label>
            <button className="btn-quiet" onClick={() => setConfirming(true)} aria-label="Reset demo">
              <RotateCcw className="size-4" aria-hidden />
              <span className="hidden xl:inline">Reset demo</span>
            </button>
          </div>
        </div>
      </header>

      <Guide />

      <main className="mx-auto max-w-[1600px] px-4 py-5 md:px-6">
        <Outlet />
      </main>

      <nav aria-label="Main" className="no-print fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-white lg:hidden">
        {nav.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.to === '/'}
            className={({ isActive }) =>
              cn(
                'flex min-h-16 flex-1 flex-col items-center justify-center gap-0.5 border-t-4 text-sm font-semibold',
                isActive ? 'border-signal text-ink' : 'border-transparent text-soft',
              )
            }
          >
            <n.icon className="size-5" aria-hidden />
            {n.label}
          </NavLink>
        ))}
      </nav>

      {confirming && (
        <Modal
          title="Reset the demo?"
          onClose={() => setConfirming(false)}
          footer={
            <>
              <button className="btn-plain" onClick={() => setConfirming(false)}>
                Keep my changes
              </button>
              <button
                className="btn-main"
                onClick={() => {
                  reset()
                  setConfirming(false)
                  navigate('/')
                }}
              >
                Reset demo
              </button>
            </>
          }
        >
          <p>Every job, part and invoice goes back to how it was when you first opened TorqueDesk.</p>
        </Modal>
      )}
    </div>
  )
}
