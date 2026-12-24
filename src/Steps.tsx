import type { Effect } from './App.tsx'
import { ruleText, type Answers, type QuestionId } from './rules.ts'
import { QUESTIONS } from './sample.ts'

interface Props {
  answers: Answers
  active: QuestionId
  effect: Effect | null
  onOpen: (question: QuestionId) => void
}

export function Steps({ answers, active, effect, onOpen }: Props) {
  return (
    <section className="card steps" aria-labelledby="steps-heading">
      <h2 id="steps-heading">The drafted coworker</h2>
      <ol>
        <li>List every open invoice in the Excel log.</li>
        <li>
          Check each invoice against your rules.
          <ul className="rules">
            {QUESTIONS.map((q) => {
              const set = answers[q.id] !== null
              const fresh = effect?.question === q.id
              return (
                // Re-keying on each answer replays the highlight; the button inside
                // is never focused at that moment, because answers come from the card.
                <li key={fresh ? `${q.id}-${effect.stamp}` : q.id}>
                  <button
                    type="button"
                    className={['rule', set ? 'set' : 'unset', fresh ? 'fresh' : ''].join(' ')}
                    data-active={q.id === active || undefined}
                    onClick={() => onOpen(q.id)}
                  >
                    <span>{ruleText(q.id, answers)}</span>
                    <span className="rule-action">
                      {set ? 'Change' : 'Answer'}
                      <span className="sr"> the {q.topic} question</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </li>
        <li>Draft an Outlook reminder to the subcontractor for each invoice that passes.</li>
        <li>Record the date under “Last reminded” in the log.</li>
      </ol>
    </section>
  )
}
