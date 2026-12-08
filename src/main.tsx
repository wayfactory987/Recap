import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource/cormorant-garamond/500.css'
import '@fontsource/cormorant-garamond/600.css'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import './styles.css'
import App from './App'
import { AuthProvider } from './context/auth'
import ErrorBoundary from './components/ErrorBoundary'
import { isConfigured } from './lib/supabase'

const root = ReactDOM.createRoot(document.getElementById('root')!)

if (!isConfigured) {
  root.render(
    <main className="page narrow">
      <h1>Recap isn’t configured yet</h1>
      <p>Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (see .env.example), then rebuild.</p>
    </main>,
  )
} else {
  root.render(
    <React.StrictMode>
      <ErrorBoundary>
        <BrowserRouter>
          <AuthProvider>
            <App />
          </AuthProvider>
        </BrowserRouter>
      </ErrorBoundary>
    </React.StrictMode>,
  )
}
