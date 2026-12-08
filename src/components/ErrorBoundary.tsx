import { Component, type ReactNode } from 'react'

export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="page narrow">
        <h1>Something broke</h1>
        <p>Reload the page. If it keeps happening, your latest changes are safe, and you can try again in a few minutes.</p>
        <button className="btn" onClick={() => window.location.assign('/')}>Reload</button>
      </main>
    )
  }
}
