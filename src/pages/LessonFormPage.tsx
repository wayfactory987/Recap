import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { createLesson, getLesson, getProfile, getStudent, updateLesson, type Student } from '../lib/api'
import { LIMITS, clean, friendlyError, isUuid, todayISO, validateText } from '../lib/validate'
import ProgressCard from '../components/ProgressCard'

export default function LessonFormPage() {
  const { studentId, lessonId } = useParams()
  const navigate = useNavigate()
  const editing = Boolean(lessonId)
  const [student, setStudent] = useState<Student | null | undefined>(undefined)
  const [instructor, setInstructor] = useState<string | null>(null)
  const [date, setDate] = useState(todayISO())
  const [workedOn, setWorkedOn] = useState('')
  const [win, setWin] = useState('')
  const [nextStep, setNextStep] = useState('')
  const [privateNote, setPrivateNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!isUuid(studentId)) return
    getStudent(studentId).then(setStudent).catch((e) => setError(friendlyError(e)))
    getProfile().then((p) => setInstructor(p.display_name || null)).catch(() => undefined)
    if (lessonId && isUuid(lessonId)) {
      getLesson(lessonId)
        .then((l) => {
          if (!l) return setError('That card no longer exists.')
          setDate(l.lesson_date)
          setWorkedOn(l.worked_on)
          setWin(l.win)
          setNextStep(l.next_step)
          setPrivateNote(l.private_note)
        })
        .catch((e) => setError(friendlyError(e)))
    }
  }, [studentId, lessonId])

  if (!isUuid(studentId) || (lessonId !== undefined && !isUuid(lessonId))) return <Navigate to="/app" replace />
  if (student === null) return <Navigate to="/app" replace />
  if (student === undefined) return error ? <p className="msg error" role="alert">{error}</p> : <p className="status" role="status">Loading…</p>

  const sid = student.id

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    const err =
      validateText('What you worked on', workedOn, LIMITS.workedOn) ??
      validateText('The win', win, LIMITS.win) ??
      validateText('Next time', nextStep, LIMITS.nextStep) ??
      validateText('Note to self', privateNote, LIMITS.privateNote, false) ??
      (/^\d{4}-\d{2}-\d{2}$/.test(date) ? null : 'Choose a valid date.')
    if (err) return setError(err)
    const input = { lesson_date: date, worked_on: clean(workedOn), win: clean(win), next_step: clean(nextStep), private_note: clean(privateNote) }
    setBusy(true)
    try {
      if (editing && lessonId) {
        await updateLesson(lessonId, input)
        navigate(`/app/students/${sid}`, { replace: true })
      } else {
        const created = await createLesson(sid, input)
        // Land on the student page with this card's send panel already open.
        navigate(`/app/students/${sid}`, { replace: true, state: { openLesson: created.id } })
      }
    } catch (e) {
      setError(friendlyError(e))
      setBusy(false)
    }
  }

  return (
    <>
      <p className="crumb"><Link to={`/app/students/${sid}`}>{student.name}</Link></p>
      <h1>{editing ? 'Edit card' : 'Write a card'}</h1>
      <div className="split">
        <form onSubmit={submit} noValidate>
          <label>
            Lesson date
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} max="2100-01-01" min="2000-01-01" required />
          </label>
          <label>
            What we worked on
            <textarea rows={3} value={workedOn} onChange={(e) => setWorkedOn(e.target.value)} maxLength={LIMITS.workedOn} />
            <span className="hint">{workedOn.length} / {LIMITS.workedOn}</span>
          </label>
          <label>
            A win
            <textarea rows={2} value={win} onChange={(e) => setWin(e.target.value)} maxLength={LIMITS.win} />
            <span className="hint">{win.length} / {LIMITS.win}</span>
          </label>
          <label>
            Next time
            <textarea rows={2} value={nextStep} onChange={(e) => setNextStep(e.target.value)} maxLength={LIMITS.nextStep} />
            <span className="hint">{nextStep.length} / {LIMITS.nextStep}</span>
          </label>
          <label>
            Note to self (optional)
            <textarea rows={2} value={privateNote} onChange={(e) => setPrivateNote(e.target.value)} maxLength={LIMITS.privateNote} />
            <span className="hint">Only you see this, never the parent. Good for “lost focus after 20 minutes” or “revisit variables”. {privateNote.length} / {LIMITS.privateNote}</span>
          </label>
          {error && <p className="msg error" role="alert">{error}</p>}
          <button className="btn" disabled={busy}>{editing ? 'Save changes' : 'Save and send'}</button>
        </form>

        <div className="preview" aria-label="Preview of what the parent sees">
          <p className="quiet">What the parent will see</p>
          <ProgressCard
            card={{
              studentName: student.name,
              subject: student.subject,
              instructor,
              date,
              workedOn: clean(workedOn) || 'The skills or pieces you covered.',
              win: clean(win) || 'Something that went well.',
              nextStep: clean(nextStep) || 'What to practise before the next lesson.',
            }}
          />
        </div>
      </div>
    </>
  )
}
