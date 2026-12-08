import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  cardUrl, deleteLesson, deleteStudent, getContact, getProfile, getStudent, listLessons, listNotes, progressUrl,
  rotateLessonToken, rotateStudentToken, setLessonShare, setStudentShare,
  type Contact, type Lesson, type Note, type Student,
} from '../lib/api'
import { formatDate, friendlyError, isUuid, renderMessage } from '../lib/validate'
import ShareLink from '../components/ShareLink'
import PrepPanel from '../components/PrepPanel'
import ParentPanel from '../components/ParentPanel'
import NotesPanel from '../components/NotesPanel'
import DetailsPanel from '../components/DetailsPanel'

export default function StudentPage() {
  const { studentId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const justSaved = (location.state as { openLesson?: string } | null)?.openLesson ?? null

  const [student, setStudent] = useState<Student | null | undefined>(undefined)
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [contact, setContact] = useState<Contact | null>(null)
  const [notes, setNotes] = useState<Note[]>([])
  const [template, setTemplate] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [openShare, setOpenShare] = useState<string | null>(justSaved)
  const [pendingDelete, setPendingDelete] = useState<string | null>(null)

  useEffect(() => {
    if (!isUuid(studentId)) return
    Promise.all([getStudent(studentId), listLessons(studentId), getContact(studentId), listNotes(studentId), getProfile()])
      .then(([s, l, c, n, p]) => {
        setStudent(s)
        setLessons(l)
        setContact(c)
        setNotes(n)
        setTemplate(p.message_template)
      })
      .catch((e) => setError(friendlyError(e)))
  }, [studentId])

  if (!isUuid(studentId)) return <Navigate to="/app" replace />
  if (error) return <p className="msg error" role="alert">{error}</p>
  if (student === undefined) return <p className="status" role="status">Loading…</p>
  if (student === null) return <Navigate to="/app" replace />

  const s = student
  const message = renderMessage(template, s.name)
  const patchLesson = (id: string, patch: Partial<Lesson>) =>
    setLessons((cur) => cur.map((l) => (l.id === id ? { ...l, ...patch } : l)))

  async function removeStudent() {
    try {
      await deleteStudent(s.id)
      navigate('/app', { replace: true })
    } catch (e) {
      setError(friendlyError(e))
    }
  }

  async function removeLesson(id: string) {
    try {
      await deleteLesson(id)
      setLessons((cur) => cur.filter((l) => l.id !== id))
      setPendingDelete(null)
    } catch (e) {
      setError(friendlyError(e))
    }
  }

  return (
    <>
      <p className="crumb"><Link to="/app">All students</Link></p>
      <header className="student-head">
        <div>
          <h1>{s.name}</h1>
          <p className="quiet">{[s.subject, s.level].filter(Boolean).join(' · ')}</p>
        </div>
        <Link className="btn" to={`/app/students/${s.id}/cards/new`}>Write a card</Link>
      </header>

      <PrepPanel student={s} last={lessons[0]} noteCount={notes.length} />
      <NotesPanel studentId={s.id} studentName={s.name} notes={notes} onChange={setNotes} />
      <ParentPanel studentId={s.id} contact={contact} onChange={setContact} />

      <h2>Cards</h2>
      {lessons.length === 0 && <p className="empty">No cards yet. After your next lesson, write three lines and send them to the parent.</p>}

      <ol className="timeline">
        {lessons.map((l) => (
          <li key={l.id}>
            <time>{formatDate(l.lesson_date)}</time>
            <dl className="entry">
              <div><dt>What we worked on</dt><dd>{l.worked_on}</dd></div>
              <div><dt>A win</dt><dd>{l.win}</dd></div>
              <div><dt>Next time</dt><dd>{l.next_step}</dd></div>
              {l.private_note && <div className="entry-private"><dt>Note to self (not shown to parents)</dt><dd>{l.private_note}</dd></div>}
            </dl>
            <div className="row">
              <button className="btn small" onClick={() => setOpenShare(openShare === l.id ? null : l.id)} aria-expanded={openShare === l.id}>
                Send to parent
              </button>
              <Link className="btn small ghost" to={`/app/students/${s.id}/cards/${l.id}/edit`}>Edit</Link>
              {pendingDelete === l.id ? (
                <span className="quiet">
                  Delete this card?{' '}
                  <button className="linkish danger" onClick={() => removeLesson(l.id)}>Delete</button>{' '}
                  <button className="linkish" onClick={() => setPendingDelete(null)}>Keep</button>
                </span>
              ) : (
                <button className="linkish" onClick={() => setPendingDelete(l.id)}>Delete</button>
              )}
            </div>
            {openShare === l.id && (
              <ShareLink
                title={`Card for ${formatDate(l.lesson_date)}`}
                message={message}
                phone={contact?.phone}
                parentName={contact?.parent_name}
                url={cardUrl(l.share_token)}
                enabled={l.share_enabled}
                onToggle={async (on) => {
                  await setLessonShare(l.id, on)
                  patchLesson(l.id, { share_enabled: on })
                }}
                onRotate={async () => {
                  const token = await rotateLessonToken(l.id)
                  patchLesson(l.id, { share_token: token })
                }}
              />
            )}
          </li>
        ))}
      </ol>

      <ShareLink
        title={`${s.name}’s progress page`}
        message={message}
        phone={contact?.phone}
        parentName={contact?.parent_name}
        url={progressUrl(s.share_token)}
        enabled={s.share_enabled}
        onToggle={async (on) => {
          await setStudentShare(s.id, on)
          setStudent({ ...s, share_enabled: on })
        }}
        onRotate={async () => {
          const token = await rotateStudentToken(s.id)
          setStudent({ ...s, share_token: token })
        }}
      />
      <p className="quiet">The progress page shows every card for {s.name} in one place and updates as you add new ones. It never shows your private notes or the parent’s number.</p>

      <DetailsPanel key={`${s.name}${s.level}${s.goal}${s.subject}`} student={s} onSaved={setStudent} />

      <section className="danger-zone">
        {confirmDelete ? (
          <p>
            Delete {s.name} and all their cards and notes? This cannot be undone, and their links stop working.{' '}
            <button className="linkish danger" onClick={removeStudent}>Delete student</button>{' '}
            <button className="linkish" onClick={() => setConfirmDelete(false)}>Cancel</button>
          </p>
        ) : (
          <button className="linkish danger" onClick={() => setConfirmDelete(true)}>Delete student</button>
        )}
      </section>
    </>
  )
}
