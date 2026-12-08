import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { deleteMyAccount, exportMyData, getProfile, updateProfile } from '../lib/api'
import { DEFAULT_MESSAGE, LIMITS, clean, friendlyError, validateText } from '../lib/validate'

export default function SettingsPage() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [template, setTemplate] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    getProfile()
      .then((p) => {
        setName(p.display_name)
        setTemplate(p.message_template)
        setLoaded(true)
      })
      .catch((e) => setMsg({ kind: 'error', text: friendlyError(e) }))
  }, [])

  async function saveName(e: FormEvent) {
    e.preventDefault()
    const err = validateText('Your name', name, LIMITS.displayName) ?? validateText('Message', template, LIMITS.messageTemplate, false)
    if (err) return setMsg({ kind: 'error', text: err })
    try {
      await updateProfile({ display_name: clean(name), message_template: clean(template) })
      setMsg({ kind: 'ok', text: 'Saved.' })
    } catch (e) {
      setMsg({ kind: 'error', text: friendlyError(e) })
    }
  }

  async function download() {
    try {
      const data = await exportMyData()
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'recap-export.json'
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      setMsg({ kind: 'error', text: friendlyError(e) })
    }
  }

  async function removeAccount() {
    setBusy(true)
    try {
      await deleteMyAccount()
      navigate('/', { replace: true })
    } catch (e) {
      setMsg({ kind: 'error', text: friendlyError(e) })
      setBusy(false)
    }
  }

  return (
    <>
      <h1>Settings</h1>
      {msg && <p className={`msg ${msg.kind}`} role={msg.kind === 'error' ? 'alert' : 'status'}>{msg.text}</p>}

      <form onSubmit={saveName} noValidate>
        <h2>Your profile</h2>
        <label>
          Shown to parents on every card
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={LIMITS.displayName} disabled={!loaded} autoComplete="name" />
        </label>
        <label>
          Message that goes with every link
          <input value={template} onChange={(e) => setTemplate(e.target.value)} maxLength={LIMITS.messageTemplate} disabled={!loaded} placeholder={DEFAULT_MESSAGE} />
          <span className="hint">Write it in the language your parents use. {'{student}'} is replaced with the child’s name, for example: Здравей! Ето напредъка на {'{student}'}:</span>
        </label>
        <button className="btn" disabled={!loaded}>Save</button>
      </form>

      <section>
        <h2>Your data</h2>
        <p>Download everything stored in your account as a JSON file.</p>
        <button className="btn ghost" onClick={download}>Download my data</button>
      </section>

      <section className="danger-zone">
        <h2>Delete account</h2>
        <p>This permanently deletes your account, every student and every card. All shared links stop working immediately.</p>
        <label>
          Type DELETE to confirm
          <input value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" />
        </label>
        <button className="btn danger-btn" disabled={confirm !== 'DELETE' || busy} onClick={removeAccount}>Delete my account</button>
      </section>
    </>
  )
}
