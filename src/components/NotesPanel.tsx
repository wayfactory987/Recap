import { useState, type FormEvent } from 'react'
import { createNote, deleteNote, updateNote, type Note } from '../lib/api'
import { LIMITS, clean, friendlyError, validateText } from '../lib/validate'

type Props = { studentId: string; studentName: string; notes: Note[]; onChange: (n: Note[]) => void }

/** Per-child teaching notes, like the paper notebook: "how to explain loops to Mila". */
export default function NotesPanel({ studentId, studentName, notes, onChange }: Props) {
  const [editingId, setEditingId] = useState<string | 'new' | null>(null)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<string | null>(null)

  function open(n: Note | null) {
    setEditingId(n ? n.id : 'new')
    setTitle(n?.title ?? '')
    setBody(n?.body ?? '')
    setError(null)
  }

  async function save(e: FormEvent) {
    e.preventDefault()
    const err = validateText('Topic', title, LIMITS.noteTitle) ?? validateText('Note', body, LIMITS.noteBody, false)
    if (err) return setError(err)
    setBusy(true)
    try {
      const t = clean(title)
      const b = clean(body)
      if (editingId === 'new') {
        const n = await createNote(studentId, t, b)
        onChange([n, ...notes])
      } else if (editingId) {
        await updateNote(editingId, t, b)
        onChange(notes.map((n) => (n.id === editingId ? { ...n, title: t, body: b } : n)))
      }
      setEditingId(null)
    } catch (e2) {
      setError(friendlyError(e2))
    } finally {
      setBusy(false)
    }
  }

  async function remove(id: string) {
    try {
      await deleteNote(id)
      onChange(notes.filter((n) => n.id !== id))
      setPendingDelete(null)
    } catch (e2) {
      setError(friendlyError(e2))
    }
  }

  return (
    <section aria-label="Teaching notes">
      <h2>How to explain things to {studentName}</h2>
      {notes.length === 0 && editingId === null && (
        <p className="empty">Write down what works for this child, such as the example that finally made loops click. Only you can see these notes.</p>
      )}

      <ul className="notes">
        {notes.map((n) =>
          editingId === n.id ? null : (
            <li key={n.id}>
              <h3>{n.title}</h3>
              {n.body && <p className="note-body">{n.body}</p>}
              <div className="row quiet">
                <button className="linkish" onClick={() => open(n)}>Edit</button>
                {pendingDelete === n.id ? (
                  <span>
                    Delete this note?{' '}
                    <button className="linkish danger" onClick={() => remove(n.id)}>Delete</button>{' '}
                    <button className="linkish" onClick={() => setPendingDelete(null)}>Keep</button>
                  </span>
                ) : (
                  <button className="linkish" onClick={() => setPendingDelete(n.id)}>Delete</button>
                )}
              </div>
            </li>
          ),
        )}
      </ul>

      {editingId !== null ? (
        <form onSubmit={save} noValidate>
          <label>
            Topic
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={LIMITS.noteTitle} autoComplete="off" />
          </label>
          <label>
            What works for {studentName}
            <textarea rows={4} value={body} onChange={(e) => setBody(e.target.value)} maxLength={LIMITS.noteBody} />
            <span className="hint">{body.length} / {LIMITS.noteBody}</span>
          </label>
          {error && <p className="msg error" role="alert">{error}</p>}
          <div className="row">
            <button className="btn small" disabled={busy}>Save note</button>
            <button type="button" className="linkish" onClick={() => setEditingId(null)}>Cancel</button>
          </div>
        </form>
      ) : (
        <button className="btn ghost small" onClick={() => open(null)}>Add a note</button>
      )}
    </section>
  )
}
