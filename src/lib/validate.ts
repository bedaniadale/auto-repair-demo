export type Values = Record<string, string>

export interface Rule {
  /** Longest text the field takes. */
  max?: number
  /** Gets the tidied value; returns a plain message when it is not usable. */
  check: (value: string, all: Values) => string | null
}

/** Trim the ends and collapse runs of spaces, keeping line breaks. */
export const tidy = (value: string): string => value.replace(/[^\S\n]+/g, ' ').trim()

export const required = (what: string, max: number): Rule => ({
  max,
  check: (v) => (!v ? `Enter ${what}.` : v.length > max ? `Keep this under ${max} characters.` : null),
})

export const optional = (max: number): Rule => ({
  max,
  check: (v) => (v.length > max ? `Keep this under ${max} characters.` : null),
})

export const phone: Rule = {
  max: 24,
  check: (v) => (/^[\d\s()+.x-]+$/i.test(v) && v.replace(/\D/g, '').length >= 7 ? null : 'Enter a phone number with at least 7 digits.'),
}

export const email: Rule = {
  max: 80,
  check: (v, all) => {
    if (!v) return all.contact === 'email' || all.preferredContact === 'email' ? 'Enter an email, or choose another way to reach them.' : null
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? null : 'Enter an email like name@example.com.'
  },
}

export const number = (min: number, max: number, { decimals = 0 } = {}): Rule => ({
  check: (v) => {
    const n = Number(v)
    const range = `from ${min.toLocaleString('en-US')} to ${max.toLocaleString('en-US')}`
    if (!v || !Number.isFinite(n) || n < min || n > max) return `Enter a ${decimals ? '' : 'whole '}number ${range}.`
    if (Math.abs(n * 10 ** decimals - Math.round(n * 10 ** decimals)) > 1e-6) {
      return decimals ? `Use no more than ${decimals} decimal ${decimals === 1 ? 'place' : 'places'}.` : `Enter a whole number ${range}.`
    }
    return null
  },
})

export const year: Rule = {
  max: 4,
  check: (v) => {
    const last = new Date().getFullYear() + 1
    return /^\d{4}$/.test(v) && Number(v) >= 1920 && Number(v) <= last ? null : `Enter a year from 1920 to ${last}.`
  },
}

/** A pickup promise has to be ahead of us, and not absurdly far. */
export function promiseProblem(value: string): string | null {
  const t = new Date(value).getTime()
  if (!value || Number.isNaN(t)) return 'Choose a date and time.'
  if (t <= Date.now()) return 'That time has already passed. Choose a later one.'
  if (t > Date.now() + 366 * 86_400_000) return 'Choose a date within the next year.'
  return null
}

export function findProblems(rules: Record<string, Rule>, values: Values): Record<string, string> {
  const problems: Record<string, string> = {}
  for (const [name, rule] of Object.entries(rules)) {
    const problem = rule.check(values[name] ?? '', values)
    if (problem) problems[name] = problem
  }
  return problems
}
