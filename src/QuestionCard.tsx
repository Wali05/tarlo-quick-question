import type { RefObject } from 'react'
import type { Effect } from './App.tsx'
import {
  OUTCOME_LABEL,
  QUESTION_IDS,
  isComplete,
  type Answers,
  type QuestionId,
  type Result,
} from './rules.ts'
import { QUESTIONS } from './sample.ts'

interface Props {
  answers: Answers
  active: QuestionId
  results: Result[]
  effect: Effect | null
  headingRef: RefObject<HTMLHeadingElement | null>
  onAnswer: (question: QuestionId, value: string) => void
  onOpen: (question: QuestionId) => void
  onShowBatch: () => void
}

export function QuestionCard(props: Props) {
  const { answers, active, results, effect, headingRef, onAnswer, onOpen, onShowBatch } = props
  const question = QUESTIONS.find((q) => q.id === active)!
  const answered = QUESTION_IDS.filter((id) => answers[id] !== null).length
  const complete = isComplete(answers)

  // Next unanswered question after this one, wrapping round.
  const at = QUESTION_IDS.indexOf(active)
  const next = [...QUESTION_IDS.slice(at + 1), ...QUESTION_IDS.slice(0, at)].find(
    (id) => answers[id] === null,
  )

  return (
    <section className="card question" aria-labelledby="question-heading">
      <div className="picker" role="group" aria-label="Questions">
        {QUESTIONS.map((q, i) => {
          const done = answers[q.id] !== null
          return (
            <button
              key={q.id}
              type="button"
              aria-current={q.id === active ? 'step' : undefined}
              onClick={() => onOpen(q.id)}
            >
              <span className={done ? 'num done' : 'num'} aria-hidden="true">
                {done ? <Tick /> : i + 1}
              </span>
              <span>{q.topic}</span>
              <span className="sr">{done ? ', answered' : ', not answered'}</span>
            </button>
          )
        })}
      </div>

      <div className="question-body">
        <p className="seen">{question.seen}</p>
        <h2 id="question-heading" ref={headingRef} tabIndex={-1}>
          {question.ask}
        </h2>

        <div className="options" role="radiogroup" aria-labelledby="question-heading">
          {question.options.map((o) => (
            <label key={o.value} className="option">
              <input
                type="radio"
                name={question.id}
                value={o.value}
                checked={answers[question.id] === o.value}
                onChange={() => onAnswer(question.id, o.value)}
              />
              <span>{o.label}</span>
            </label>
          ))}
        </div>

        <div className="effect">
          <p role="status">{describeEffect(active, answers, results, effect)}</p>
          <button type="button" className="link only-narrow" onClick={onShowBatch}>
            See next week’s batch
          </button>
        </div>
      </div>

      <div className={complete ? 'card-foot ready' : 'card-foot'}>
        <div role="status">
          {complete ? (
            <>
              <h3>Ready for admin review</h3>
              <p>
                A recording creates a draft, not permission to act. A workspace admin approves this
                exact version before it can run.
              </p>
            </>
          ) : (
            <p>{answered} of 3 answered</p>
          )}
        </div>
        {next && (
          <button
            type="button"
            className={answers[active] === null ? 'next quiet' : 'next'}
            onClick={() => onOpen(next)}
          >
            {answers[active] === null ? 'Skip for now' : 'Next question'}
          </button>
        )}
      </div>
    </section>
  )
}

function describeEffect(
  active: QuestionId,
  answers: Answers,
  results: Result[],
  effect: Effect | null,
): string {
  if (effect?.question === active) {
    if (effect.changes.length === 0) return 'Rule updated. No outcomes change in this batch.'
    const groups = new Map<string, string[]>()
    for (const { id, from, to } of effect.changes) {
      const key = `${OUTCOME_LABEL[from]} → ${OUTCOME_LABEL[to]}`
      groups.set(key, [...(groups.get(key) ?? []), id])
    }
    return [...groups].map(([move, ids]) => `${list(ids)}: ${move}`).join('\n')
  }
  const waiting = results.filter((r) => r.askedBy.includes(active)).map((r) => r.id)
  if (answers[active] !== null) return 'Answered. Pick another option to change the rule.'
  return waiting.length > 0
    ? `Until you answer, I’ll check with you on ${list(waiting)}.`
    : 'Nothing in this batch is waiting on this answer.'
}

function list(ids: string[]): string {
  return ids.length < 2 ? ids.join('') : `${ids.slice(0, -1).join(', ')} and ${ids.at(-1)}`
}

function Tick() {
  return (
    <svg viewBox="0 0 12 12" width="12" height="12">
      <path d="M2.5 6.5 5 9l4.5-5.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
