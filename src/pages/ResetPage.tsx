import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/auth'
import { supabase } from '../lib/supabase'
import { validatePassword } from '../lib/validate'

export default function ResetPage() {
  const { session, loading } = useAuth()
  const navigate = useNavigate()
  const [pw, setPw] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (loading) return <p className="status" role="status">Loading…</p>
  if (!session)
    return (
      <main className="page narrow">
        <h1>This reset link has expired</h1>
        <p>Reset links work once and expire quickly. <Link to="/">Request a new one</Link>.</p>
      </main>
    )

  async function submit(e: FormEvent) {
    e.preventDefault()
    const err = validatePassword(pw)
    if (err) return setError(err)
    setBusy(true)
    const { error: upErr } = await supabase.auth.updateUser({ password: pw })
    setBusy(false)
    if (upErr) return setError('Could not update the password. Request a new reset link.')
    navigate('/app', { replace: true })
  }

  return (
    <main className="page narrow">
      <h1>Choose a new password</h1>
      <form onSubmit={submit} noValidate>
        <label>
          New password
          <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" maxLength={128} required />
        </label>
        {error && <p className="msg error" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>Save password</button>
      </form>
    </main>
  )
}
