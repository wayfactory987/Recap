// Limits mirror the CHECK constraints in supabase/schema.sql.
export const LIMITS = {
  name: 60,
  subject: 60,
  workedOn: 500,
  win: 300,
  nextStep: 300,
  displayName: 80,
  level: 60,
  goal: 200,
  noteTitle: 80,
  noteBody: 1500,
  privateNote: 500,
  parentName: 80,
  messageTemplate: 300,
} as const

/** Phone numbers typed without a country code are assumed to be in this country (Bulgaria). */
export const DEFAULT_COUNTRY_CODE = '359'

/**
 * Turns what a teacher types into E.164 (+359881234567), or null if it can't be a phone number.
 * Accepts: 0881234567, 088 123 4567, +359 88 123 4567, 00359..., 359881234567.
 */
export function normalizePhone(input: string, cc: string = DEFAULT_COUNTRY_CODE): string | null {
  let s = input.trim().replace(/[\s().\-/]/g, '')
  if (s.startsWith('+')) {
    /* already international */
  } else if (s.startsWith('00')) s = '+' + s.slice(2)
  else if (s.startsWith(cc) && s.length >= cc.length + 8) s = '+' + s
  else if (s.startsWith('0')) s = '+' + cc + s.slice(1)
  else return null
  return /^\+[1-9]\d{7,14}$/.test(s) ? s : null
}

export const DEFAULT_MESSAGE = 'Here is {student}’s progress:'

/** Fills the teacher's message template. Only {student} is supported. */
export function renderMessage(template: string, studentName: string): string {
  const t = clean(template) || DEFAULT_MESSAGE
  return t.split('{student}').join(studentName)
}

export function daysSince(iso: string): number | null {
  const d = parseISODate(iso)
  if (!d) return null
  const today = new Date()
  const a = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  const b = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
  return Math.round((a - b) / 86_400_000)
}

export function relativeDays(iso: string): string {
  const n = daysSince(iso)
  if (n === null) return ''
  if (n <= 0) return 'today'
  if (n === 1) return 'yesterday'
  if (n < 14) return `${n} days ago`
  if (n < 60) return `${Math.round(n / 7)} weeks ago`
  return `${Math.round(n / 30)} months ago`
}

export const FREE_STUDENT_LIMIT = 5
export const MIN_PASSWORD = 10

/** Removes control characters (keeps tabs and newlines) and trims. */
export function clean(input: string): string {
  // eslint-disable-next-line no-control-regex
  return input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim()
}

export function validateText(label: string, value: string, max: number, required = true): string | null {
  const v = clean(value)
  if (required && v.length === 0) return `${label} is required.`
  if (v.length > max) return `${label} must be ${max} characters or fewer.`
  return null
}

export function validatePassword(pw: string): string | null {
  if (pw.length < MIN_PASSWORD) return `Use at least ${MIN_PASSWORD} characters.`
  if (pw.length > 128) return 'Use 128 characters or fewer.'
  if (/^(.)\1+$/.test(pw)) return 'Choose a password that is not one repeated character.'
  return null
}

export function isValidEmail(email: string): boolean {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)
}

/** Share tokens are 128 bits of randomness, hex-encoded. */
export function isValidToken(t: string | undefined): t is string {
  return typeof t === 'string' && /^[a-f0-9]{32}$/.test(t)
}

export function isUuid(t: string | undefined): t is string {
  return typeof t === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(t)
}

export function todayISO(): string {
  const d = new Date()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

/** Parses YYYY-MM-DD as a local date (avoids the UTC off-by-one-day bug). */
export function parseISODate(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s)
  if (!m) return null
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return Number.isNaN(d.getTime()) ? null : d
}

export function formatDate(s: string): string {
  const d = parseISODate(s)
  return d ? new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'long', year: 'numeric' }).format(d) : s
}

/** Maps raw errors to messages that explain what to do, without leaking internals. */
export function friendlyError(err: unknown): string {
  const msg = err && typeof err === 'object' && 'message' in err ? String((err as { message: unknown }).message) : ''
  if (msg.includes('free_plan_limit')) return `The free plan includes ${FREE_STUDENT_LIMIT} students. Remove a student to add another.`
  if (msg.includes('student_cap')) return 'You have reached the maximum number of students.'
  if (msg.includes('note_cap')) return 'That student has reached the maximum number of notes.'
  if (msg.includes('daily_card_cap')) return 'You have reached today’s card limit. Try again tomorrow.'
  if (/failed to fetch|network/i.test(msg)) return 'Could not reach the server. Check your connection and try again.'
  return 'Something went wrong. Please try again.'
}
