import { useState } from 'react'
import SendActions from './SendActions'

type Props = {
  title: string
  url: string
  message: string
  phone?: string | null
  parentName?: string
  enabled: boolean
  onToggle: (enabled: boolean) => Promise<void>
  onRotate: () => Promise<void>
}

export default function ShareLink({ title, url, message, phone, parentName, enabled, onToggle, onRotate }: Props) {
  const [confirmRotate, setConfirmRotate] = useState(false)
  const [busy, setBusy] = useState(false)

  async function run(fn: () => Promise<void>) {
    setBusy(true)
    try {
      await fn()
    } finally {
      setBusy(false)
      setConfirmRotate(false)
    }
  }

  return (
    <section className="sharebox" aria-label={title}>
      <h3>{title}</h3>
      {enabled ? (
        <>
          <SendActions url={url} message={message} phone={phone} parentName={parentName} emailSubject={title} />
          <input className="url" readOnly value={url} aria-label={`${title} URL`} onFocus={(e) => e.currentTarget.select()} />
          <div className="row quiet">
            <button className="linkish" disabled={busy} onClick={() => run(() => onToggle(false))}>Turn link off</button>
            {confirmRotate ? (
              <span>
                The old link will stop working.{' '}
                <button className="linkish danger" disabled={busy} onClick={() => run(onRotate)}>Create new link</button>{' '}
                <button className="linkish" onClick={() => setConfirmRotate(false)}>Cancel</button>
              </span>
            ) : (
              <button className="linkish" onClick={() => setConfirmRotate(true)}>Replace link</button>
            )}
          </div>
        </>
      ) : (
        <p className="quiet">
          This link is off, so nobody can open it.{' '}
          <button className="linkish" disabled={busy} onClick={() => run(() => onToggle(true))}>Turn link on</button>
        </p>
      )}
    </section>
  )
}
