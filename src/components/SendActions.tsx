import { useState } from 'react'
import { copyText, mailtoUrl, viberChatUrl, whatsappUrl } from '../lib/messaging'

type Props = {
  url: string
  message: string
  phone?: string | null
  parentName?: string
  emailSubject: string
}

/** Buttons for getting a link to a parent, with the parent's chat one tap away when a number is saved. */
export default function SendActions({ url, message, phone, parentName, emailSubject }: Props) {
  const [note, setNote] = useState<string | null>(null)
  const text = `${message}\n${url}`
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  async function copyMessage() {
    const ok = await copyText(text)
    setNote(ok ? 'Message copied.' : 'Could not copy. Select the link and copy it by hand.')
    window.setTimeout(() => setNote(null), 4000)
  }

  return (
    <div className="send">
      {phone ? (
        <p className="quiet send-to">
          To {parentName ? `${parentName}, ` : ''}
          <span className="nowrap">{phone}</span>
        </p>
      ) : (
        <p className="quiet send-to">Add the parent’s number on this page to open their chat in one tap.</p>
      )}
      <div className="row">
        {phone && (
          <a
            className="btn small"
            href={viberChatUrl(phone)}
            onClick={() => {
              void copyText(text)
              setNote('Message copied. Paste it into the Viber chat and press send.')
            }}
          >
            Open Viber chat
          </a>
        )}
        <a className="btn small ghost" target="_blank" rel="noopener noreferrer" href={whatsappUrl(text, phone)}>
          WhatsApp
        </a>
        <button className="btn small ghost" onClick={copyMessage}>Copy message</button>
        {canShare && (
          <button className="btn small ghost" onClick={() => navigator.share({ text: message, url }).catch(() => undefined)}>
            Share…
          </button>
        )}
        <a className="btn small ghost" href={mailtoUrl(emailSubject, text)}>Email</a>
      </div>
      {note && <p className="msg ok" role="status">{note}</p>}
    </div>
  )
}
