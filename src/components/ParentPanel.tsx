import { useState, type FormEvent } from 'react'
import { deleteContact, saveContact, type Contact } from '../lib/api'
import { LIMITS, clean, friendlyError, normalizePhone, validateText } from '../lib/validate'

type Props = { studentId: string; contact: Contact | null; onChange: (c: Contact | null) => void }

export default function ParentPanel({ studentId, contact, onChange }: Props) {
  const [editing, setEditing] = useState(false)
  const [parentName, setParentName] = useState(contact?.parent_name ?? '')
  const [phone, setPhone] = useState(contact?.phone ?? '')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function save(e: FormEvent) {
    e.preventDefault()
    setError(null)
    const nameErr = validateText('Parent’s name', parentName, LIMITS.parentName, false)
    if (nameErr) return setError(nameErr)
    const e164 = normalizePhone(phone)
    if (!e164) return setError('Enter a full phone number, like 088 123 4567 or +359 88 123 4567.')
    setBusy(true)
    try {
      const c = { parent_name: clean(parentName), phone: e164 }
      await saveContact(studentId, c)
      onChange(c)
      setEditing(false)
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    setBusy(true)
    try {
      await deleteContact(studentId)
      onChange(null)
      setPhone('')
      setParentName('')
      setEditing(false)
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setBusy(false)
    }
  }

  if (!editing && contact) {
    return (
      <section aria-label="Parent contact" className="contact">
        <h2>Parent</h2>
        <p>
          {contact.parent_name && <strong>{contact.parent_name}</strong>} <span className="nowrap">{contact.phone}</span>{' '}
          <button className="linkish" onClick={() => setEditing(true)}>Change</button>
        </p>
      </section>
    )
  }

  return (
    <section aria-label="Parent contact" className="contact">
      <h2>Parent</h2>
      {!editing && <p className="quiet">Save a number and every card gets a one-tap “Open Viber chat” button.</p>}
      {!editing ? (
        <button className="btn ghost small" onClick={() => setEditing(true)}>Add parent’s number</button>
      ) : (
        <form onSubmit={save} noValidate>
          <label>
            Parent’s name (optional)
            <input value={parentName} onChange={(e) => setParentName(e.target.value)} maxLength={LIMITS.parentName} autoComplete="off" />
          </label>
          <label>
            Phone number
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} autoComplete="off" inputMode="tel" />
            <span className="hint">Numbers starting with 0 are treated as Bulgarian (+359). For other countries start with + and the country code. It is only used to open the chat from your own phone, and is never shown to anyone else.</span>
          </label>
          {error && <p className="msg error" role="alert">{error}</p>}
          <div className="row">
            <button className="btn small" disabled={busy}>Save number</button>
            <button type="button" className="linkish" onClick={() => setEditing(false)}>Cancel</button>
            {contact && <button type="button" className="linkish danger" disabled={busy} onClick={remove}>Remove number</button>}
          </div>
        </form>
      )}
    </section>
  )
}
