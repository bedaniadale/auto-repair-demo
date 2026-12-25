import { AlertTriangle, Check, Info, X } from 'lucide-react'

import { useShop } from '@/store/useShop'

const ICONS = { success: Check, error: AlertTriangle, info: Info } as const
const COLORS = { success: '#7fd6a0', error: '#ffb1a6', info: '#ffffff' } as const

export function Toaster() {
  const toasts = useShop((s) => s.toasts)
  const dismiss = useShop((s) => s.dismissToast)

  return (
    <div
      role="status"
      className="no-print pointer-events-none fixed right-3 bottom-20 left-3 z-50 flex flex-col items-end gap-2 md:right-5 md:left-auto md:w-96 lg:bottom-5"
    >
      {toasts.map((t) => {
        const Icon = ICONS[t.kind]
        return (
          <div key={t.id} className="slide-in pointer-events-auto flex w-full items-center gap-3 rounded-lg bg-ink py-1 pr-1 pl-4 text-white shadow-lg">
            <Icon className="size-5 shrink-0" style={{ color: COLORS[t.kind] }} aria-hidden />
            <p className="flex-1 py-2">{t.message}</p>
            <button onClick={() => dismiss(t.id)} aria-label="Dismiss message" className="grid size-10 place-items-center rounded-md hover:bg-white/15">
              <X className="size-4" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
