import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../context/auth'
import { supabase } from '../lib/supabase'
import { LIMITS, MIN_PASSWORD, clean, isValidEmail, validatePassword, validateText } from '../lib/validate'
import ProgressCard from '../components/ProgressCard'

type Mode = 'signin' | 'signup' | 'forgot'

const SAMPLE = {
  studentName: 'Mila',
  subject: 'Piano, grade 3',
  instructor: 'Ana Petrova',
  date: '2026-12-04',
  workedOn: 'Left-hand pattern in the Clementi sonatina, and counting the rests out loud.',
  win: 'Played bars 1 to 16 hands together without stopping.',
  nextStep: 'Bars 17 to 24 at half speed. Ten minutes a day is plenty.',
}

export default function AuthPage() {
  const { session, loading } = useAuth()
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [agree, setAgree] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (!loading && session) return <Navigate to="/app" replace />

  function switchMode(m: Mode) {
    setMode(m)
    setError(null)
    setNotice(null)
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    const em = email.trim().toLowerCase()
    if (!isValidEmail(em)) return setError('Enter a valid email address.')

    setBusy(true)
    try {
      if (mode === 'forgot') {
        await supabase.auth.resetPasswordForEmail(em, { redirectTo: `${window.location.origin}/reset` })
        // Same message whether or not the account exists, so emails can't be probed.
        setNotice('If an account exists for that email, a reset link is on its way.')
      } else if (mode === 'signup') {
        const nameErr = validateText('Your name', name, LIMITS.displayName)
        if (nameErr) return setError(nameErr)
        const pwErr = validatePassword(password)
        if (pwErr) return setError(pwErr)
        if (!agree) return setError('Please confirm you have read the privacy notice.')
        const { error: err } = await supabase.auth.signUp({
          email: em,
          password,
          options: { data: { display_name: clean(name) }, emailRedirectTo: `${window.location.origin}/app` },
        })
        if (err && err.status !== 422) return setError('Could not create the account. Try again in a moment.')
        setNotice('Check your email for a confirmation link, then sign in.')
        setPassword('')
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({ email: em, password })
        if (err) setError(err.status === 429 ? 'Too many attempts. Wait a few minutes and try again.' : 'Email or password is incorrect.')
      }
    } catch {
      setError('Could not reach the server. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  const title = mode === 'signup' ? 'Create your account' : mode === 'forgot' ? 'Reset your password' : 'Sign in'

  return (
    <div className="auth">
      <aside className="auth-side">
        <img src="/brand/logo-dark.svg" alt="Recap" width="200" height="53" />
        <p className="auth-tagline">A thoughtful record of what’s possible.</p>
        <p className="auth-sub">After each lesson, add three lines. Parents get a clean progress card, and you look as organised as you are.</p>
        <div className="auth-sample" aria-hidden="true">
          <ProgressCard card={SAMPLE} />
        </div>
      </aside>

      <main className="auth-main" id="main">
        <h1>{title}</h1>
        <form onSubmit={submit} noValidate>
          {mode === 'signup' && (
            <label>
              Your name, as parents will see it
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={LIMITS.displayName} autoComplete="name" required />
            </label>
          )}
          <label>
            Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" maxLength={254} required />
          </label>
          {mode !== 'forgot' && (
            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                minLength={mode === 'signup' ? MIN_PASSWORD : undefined}
                maxLength={128}
                required
              />
              {mode === 'signup' && <span className="hint">At least {MIN_PASSWORD} characters. A few random words work well.</span>}
            </label>
          )}
          {mode === 'signup' && (
            <label className="check">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
              <span>I have read the <Link to="/privacy" target="_blank">privacy notice</Link>.</span>
            </label>
          )}
          {error && <p className="msg error" role="alert">{error}</p>}
          {notice && <p className="msg ok" role="status">{notice}</p>}
          <button className="btn" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : 'Sign in'}
          </button>
        </form>

        <p className="switch">
          {mode === 'signin' && (
            <>
              <button className="linkish" onClick={() => switchMode('signup')}>Create an account</button>
              {' · '}
              <button className="linkish" onClick={() => switchMode('forgot')}>Forgot password</button>
            </>
          )}
          {mode !== 'signin' && <button className="linkish" onClick={() => switchMode('signin')}>Back to sign in</button>}
        </p>
      </main>
    </div>
  )
}
