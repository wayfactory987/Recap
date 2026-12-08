import { useState, type FormEvent } from 'react'
import { updateStudent, type Student } from '../lib/api'
import { LIMITS, clean, friendlyError, validateText } from '../lib/validate'

export default function DetailsPanel({ student, onSaved }: { student: Student; onSaved: (s: Student) => void }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(student.name)
  const [subject, setSubject] = useState(student.subject)
  const [level, setLevel] = useState(student.level)
  const [goal, setGoal] = useState(student.goal)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function save(e: FormEvent) {
    e.preventDefault()
    const err =
      validateText('Name', name, LIMITS.name) ??
      validateText('Subject', subject, LIMITS.subject, false) ??
      validateText('Level', level, LIMITS.level, false) ??
      validateText('Goal', goal, LIMITS.goal, false)
    if (err) return setError(err)
    setBusy(true)
    try {
      const patch = { name: clean(name), subject: clean(subject), level: clean(level), goal: clean(goal) }
      await updateStudent(student.id, patch)
      onSaved({ ...student, ...patch })
      setOpen(false)
    } catch (e2) {
      setError(friendlyError(e2))
    } finally {
      setBusy(false)
    }
  }

  if (!open) {
    return (
      <section aria-label="Details">
        <button className="btn ghost small" onClick={() => setOpen(true)}>Edit details and level</button>
      </section>
    )
  }

  return (
    <section aria-label="Details">
      <h2>Details</h2>
      <form onSubmit={save} noValidate>
        <label>
          First name or nickname
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={LIMITS.name} />
        </label>
        <label>
          Subject or group
          <input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={LIMITS.subject} />
        </label>
        <label>
          Level
          <input value={level} onChange={(e) => setLevel(e.target.value)} maxLength={LIMITS.level} />
          <span className="hint">In your own words, for example “Robotics 2, can program loops” or “Grade 3”.</span>
        </label>
        <label>
          Goal
          <input value={goal} onChange={(e) => setGoal(e.target.value)} maxLength={LIMITS.goal} />
          <span className="hint">For example “Ready for the regional competition in spring”.</span>
        </label>
        {error && <p className="msg error" role="alert">{error}</p>}
        <div className="row">
          <button className="btn small" disabled={busy}>Save details</button>
          <button type="button" className="linkish" onClick={() => setOpen(false)}>Cancel</button>
        </div>
      </form>
    </section>
  )
}
