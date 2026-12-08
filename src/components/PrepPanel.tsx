import type { Lesson, Student } from '../lib/api'
import { formatDate, relativeDays } from '../lib/validate'

/** The notebook page: everything a teacher wants to see right before the lesson. */
export default function PrepPanel({ student, last, noteCount }: { student: Student; last: Lesson | undefined; noteCount: number }) {
  return (
    <section className="prep" aria-label="Before the next lesson">
      <h2>Before the next lesson</h2>
      <dl className="prep-grid">
        <div>
          <dt>Level</dt>
          <dd>{student.level || <span className="quiet">Not set yet. Add it under Details.</span>}</dd>
        </div>
        {student.goal && (
          <div>
            <dt>Goal</dt>
            <dd>{student.goal}</dd>
          </div>
        )}
        {last ? (
          <>
            <div>
              <dt>Last time, {formatDate(last.lesson_date)} <span className="quiet">({relativeDays(last.lesson_date)})</span></dt>
              <dd>{last.worked_on}</dd>
            </div>
            <div>
              <dt>How it went</dt>
              <dd>{last.win}</dd>
            </div>
            <div className="prep-next">
              <dt>Start with</dt>
              <dd>{last.next_step}</dd>
            </div>
            {last.private_note && (
              <div>
                <dt>Your note to self</dt>
                <dd>{last.private_note}</dd>
              </div>
            )}
          </>
        ) : (
          <div>
            <dt>Last time</dt>
            <dd className="quiet">No lessons recorded yet.</dd>
          </div>
        )}
      </dl>
      {noteCount > 0 && <p className="quiet">{noteCount === 1 ? '1 note' : `${noteCount} notes`} on how to explain things to {student.name} {noteCount === 1 ? 'is' : 'are'} below.</p>}
    </section>
  )
}
