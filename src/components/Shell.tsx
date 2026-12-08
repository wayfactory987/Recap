import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function Shell() {
  const navigate = useNavigate()
  async function signOut() {
    await supabase.auth.signOut()
    navigate('/', { replace: true })
  }
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="topbar">
        <Link to="/app" className="logo-link" aria-label="Recap home">
          <img src="/brand/logo.svg" alt="Recap" height="38" width="143" />
        </Link>
        <nav aria-label="Account">
          <NavLink to="/app/settings">Settings</NavLink>
          <button className="linkish" onClick={signOut}>Sign out</button>
        </nav>
      </header>
      <main id="main" className="page">
        <Outlet />
      </main>
      <footer className="sitefoot">
        <Link to="/privacy">Privacy</Link>
      </footer>
    </>
  )
}
