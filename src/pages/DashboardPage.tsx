import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { createStudent, getProfile, listOverview, type Profile, type StudentOverview } from '../lib/api'
import { FREE_STUDENT_LIMIT, LIMITS, clean, formatDate, friendlyError, relativeDays, validateText } from '../lib/validate'

export default function DashboardPage() {
  const navigate = useNavigate()
  const [students, setStudents] = useState<StudentOverview[] | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [name, setName] = useState('')
  const [subject, setSubject] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    Promise.all([listOverview(), getProfile()])
      .then(([s, p]) => {
        setStudents(s)
        setProfile(p)
      })
      .catch((e) => setError(friendlyError(e)))
  }, [])

  async function add(e: FormEvent) {
    e.preventDefault()
    setError(null)
    const err = validateText('Name', name, LIMITS.name) ?? validateText('Subject', subject, LIMITS.subject, false)
    if (err) return setError(err)
    setBusy(true)
    try {
      const s = await createStudent(clean(name), clean(subject))
      navigate(`/app/students/${s.id}`) // straight to the new student, to add level and the parent's number
    } catch (e2) {
      setError(friendlyError(e2))
      setBusy(false)
    }
  }

  const free = profile?.plan === 'free'

  return (
    <>
      <h1>Your students</h1>
      {profile && !profile.display_name && (
        <p className="msg">Parents see your name on every card. <Link to="/app/settings">Add your name</Link>.</p>
      )}
      {error && <p className="msg error" role="alert">{error}</p>}

      {students === null && !error && <p className="status" role="status">Loading…</p>}

      {students && students.length === 0 && (
        <p className="empty">No students yet. Add the first one below, then write their first card in about a minute.</p>
      )}

      {students && students.length > 0 && (
        <ul className="rows">
          {students.map((s) => (
            <li key={s.id}>
              <Link to={`/app/students/${s.id}`}>
                <span className="row-top">
                  <span className="row-name">{s.name}</span>
                  <span className="row-sub">{[s.subject, s.level].filter(Boolean).join(' · ')}</span>
                </span>
                <span className="row-last">
                  {s.last_date ? (
                    <>
                      <span className="row-when">Last lesson {formatDate(s.last_date)}, {relativeDays(s.last_date)}</span>
                      {s.last_next_step && <span className="row-next">Next: {s.last_next_step}</span>}
                    </>
                  ) : (
                    <span className="row-when">No lessons yet</span>
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <form className="inline-form" onSubmit={add} noValidate>
        <h2>Add a student</h2>
        <label>
          First name or nickname
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={LIMITS.name} autoComplete="off" />
          <span className="hint">Use a first name only. You can add their level and the parent’s number on the next page.</span>
        </label>
        <label>
          Subject or group (optional)
          <input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={LIMITS.subject} autoComplete="off" />
        </label>
        <div className="row">
          <button className="btn" disabled={busy}>Add student</button>
          {free && students && <span className="quiet">{students.length} of {FREE_STUDENT_LIMIT} on the free plan</span>}
        </div>
      </form>
    </>
  )
}
