import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getSharedCard, getSharedProgress, type SharedRow } from '../lib/api'
import { isValidToken } from '../lib/validate'
import ProgressCard, { type CardData } from '../components/ProgressCard'

function toCard(r: SharedRow): CardData | null {
  if (!r.lesson_date || !r.worked_on || !r.win || !r.next_step) return null
  return {
    studentName: r.student_name,
    subject: r.subject,
    instructor: r.instructor,
    date: r.lesson_date,
    workedOn: r.worked_on,
    win: r.win,
    nextStep: r.next_step,
  }
}

function useShared(kind: 'card' | 'progress') {
  const { token } = useParams()
  const [rows, setRows] = useState<SharedRow[] | null>(null)
  const [missing, setMissing] = useState(false)

  useEffect(() => {
    // Keep these pages out of search results.
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  useEffect(() => {
    if (!isValidToken(token)) return setMissing(true)
    const load = kind === 'card' ? getSharedCard : getSharedProgress
    load(token)
      .then((r) => (r.length === 0 ? setMissing(true) : setRows(r)))
      .catch(() => setMissing(true))
  }, [token, kind])

  return { rows, missing }
}

function Gone() {
  return (
    <main className="page narrow shared">
      <h1>This link isn’t active</h1>
      <p>The person who sent it may have turned it off or replaced it. Ask them for a new link.</p>
    </main>
  )
}

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <main className="shared">
      {children}
      <p className="shared-foot">
        <Link to="/">Recap</Link> helps tutors and coaches share progress with parents.
      </p>
    </main>
  )
}

export function SharedCardPage() {
  const { rows, missing } = useShared('card')
  if (missing) return <Gone />
  if (!rows) return <p className="status" role="status">Loading…</p>
  const card = toCard(rows[0])
  if (!card) return <Gone />
  return (
    <Frame>
      <ProgressCard card={card} />
    </Frame>
  )
}

export function SharedProgressPage() {
  const { rows, missing } = useShared('progress')
  if (missing) return <Gone />
  if (!rows) return <p className="status" role="status">Loading…</p>
  const cards = rows.map(toCard).filter((c): c is CardData => c !== null)
  const first = rows[0]
  return (
    <Frame>
      <header className="shared-head">
        <h1>{first.student_name}’s progress</h1>
        {first.instructor && <p className="quiet">With {first.instructor}</p>}
      </header>
      {cards.length === 0 ? (
        <p className="empty">No cards yet. Check back after the next lesson.</p>
      ) : (
        <div className="stack">
          {cards.map((c, i) => (
            <ProgressCard key={`${c.date}-${i}`} card={c} />
          ))}
        </div>
      )}
    </Frame>
  )
}
