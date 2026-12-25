import { cloneElement, createContext, useContext, useId, useState, type ReactElement, type ReactNode } from 'react'

import { cn } from '@/lib/utils'
import { findProblems, tidy, type Rule, type Values } from '@/lib/validate'

const FormContext = createContext<{ rules: Record<string, Rule>; problems: Record<string, string> }>({ rules: {}, problems: {} })

/** Tidies every value, checks it against its rule, and shows problems beside the fields. */
export function Form({
  rules,
  onValid,
  children,
  id,
  className,
}: {
  rules: Record<string, Rule>
  onValid: (values: Values) => void
  children: ReactNode
  id?: string
  className?: string
}) {
  const [problems, setProblems] = useState<Record<string, string>>({})
  return (
    <form
      id={id}
      className={className}
      noValidate
      onChange={(e) => {
        const name = (e.target as HTMLInputElement).name
        if (problems[name]) {
          const { [name]: _fixed, ...rest } = problems
          setProblems(rest)
        }
      }}
      onSubmit={(e) => {
        e.preventDefault()
        const form = e.currentTarget
        const values: Values = {}
        new FormData(form).forEach((v, k) => {
          if (typeof v === 'string') values[k] = tidy(v)
        })
        // Only check fields that are on screen right now.
        const present = Object.fromEntries(Object.entries(rules).filter(([name]) => form.elements.namedItem(name)))
        const found = findProblems(present, values)
        setProblems(found)
        const first = [...form.elements].find((el) => found[(el as HTMLInputElement).name])
        if (first) (first as HTMLElement).focus()
        else onValid(values)
      }}
    >
      <FormContext.Provider value={{ rules, problems }}>{children}</FormContext.Provider>
    </form>
  )
}

/** Label, input, hint and problem message, wired together for screen readers. */
export function Field({
  label,
  hint,
  problem,
  children,
  className,
}: {
  label: string
  hint?: string
  /** For inputs outside a Form. */
  problem?: string | null
  /** One input, select or textarea. */
  children: ReactElement<Record<string, unknown>>
  className?: string
}) {
  const id = useId()
  const { rules, problems } = useContext(FormContext)
  const name = children.props.name as string | undefined
  const message = problem ?? (name ? problems[name] : undefined)
  const described = [hint && `${id}-hint`, message && `${id}-problem`].filter(Boolean).join(' ') || undefined
  const max = name ? rules[name]?.max : undefined
  return (
    <div className={cn('min-w-0', className)}>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">
        {label}
      </label>
      {cloneElement(children, { id, 'aria-invalid': message ? true : undefined, 'aria-describedby': described, ...(max ? { maxLength: max } : {}) })}
      {message && (
        <p id={`${id}-problem`} role="alert" className="mt-1 text-sm font-semibold text-now">
          {message}
        </p>
      )}
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-soft">
          {hint}
        </p>
      )}
    </div>
  )
}
