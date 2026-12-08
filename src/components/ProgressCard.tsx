import { formatDate } from '../lib/validate'

export type CardData = {
  studentName: string
  subject: string
  instructor: string | null
  date: string
  workedOn: string
  win: string
  nextStep: string
}

/** The progress card. React escapes every value, so user text can never run as HTML. */
export default function ProgressCard({ card, id }: { card: CardData; id?: string }) {
  return (
    <article className="card" id={id} aria-label={`Progress card for ${card.studentName}`}>
      <header className="card-head">
        <p className="card-from">{card.instructor ?? 'Your instructor'}</p>
        <time>{formatDate(card.date)}</time>
      </header>
      <h2 className="card-title">{card.studentName}</h2>
      {card.subject && <p className="card-subject">{card.subject}</p>}
      <dl className="card-body">
        <div>
          <dt>What we worked on</dt>
          <dd>{card.workedOn}</dd>
        </div>
        <div>
          <dt>A win</dt>
          <dd>{card.win}</dd>
        </div>
        <div>
          <dt>Next time</dt>
          <dd>{card.nextStep}</dd>
        </div>
      </dl>
      <footer className="card-foot">
        <img src="/brand/symbol.svg" alt="" width="20" height="20" />
        <span>Made with Recap</span>
      </footer>
    </article>
  )
}
