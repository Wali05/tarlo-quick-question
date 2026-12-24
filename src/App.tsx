import { useRef, useState } from 'react'
import { Batch } from './Batch.tsx'
import { QuestionCard } from './QuestionCard.tsx'
import { Steps } from './Steps.tsx'
import {
  NO_ANSWERS,
  diffOutcomes,
  evaluateBatch,
  type Answers,
  type Change,
  type QuestionId,
} from './rules.ts'
import { NEXT_BATCH, RUN_DATE } from './sample.ts'

/** The effect of the most recent answer, used for highlights only. */
export interface Effect {
  question: QuestionId
  changes: Change[]
  /** Increments per answer so the row highlight replays. */
  stamp: number
}

export function App() {
  const [answers, setAnswers] = useState<Answers>(NO_ANSWERS)
  const [active, setActive] = useState<QuestionId>('zero')
  const [effect, setEffect] = useState<Effect | null>(null)
  const questionRef = useRef<HTMLHeadingElement>(null)
  const batchRef = useRef<HTMLHeadingElement>(null)

  const results = evaluateBatch(NEXT_BATCH, answers, RUN_DATE)

  function answer(question: QuestionId, value: string) {
    const next = { ...answers, [question]: value } as Answers
    const changes = diffOutcomes(results, evaluateBatch(NEXT_BATCH, next, RUN_DATE))
    setAnswers(next)
    setEffect({ question, changes, stamp: (effect?.stamp ?? 0) + 1 })
  }

  /** Open a question and move focus to it, wherever the request came from. */
  function openQuestion(question: QuestionId) {
    setActive(question)
    focusHeading(questionRef.current)
  }

  function reset() {
    setAnswers(NO_ANSWERS)
    setEffect(null)
    openQuestion('zero')
  }

  return (
    <>
      <header className="top">
        <div className="wrap">
          <p className="disclaimer">
            Unofficial prototype inspired by Tarlo · fictional sample data · not made by or
            affiliated with Tarlo
          </p>
          <div className="top-row">
            <div>
              <h1>Quick question about that</h1>
              <p className="lede">
                Your recording of “Send subcontractor invoice reminders” shows what you did. Three
                moments don’t show why.
              </p>
            </div>
            <button type="button" className="reset" onClick={reset}>
              Reset
            </button>
          </div>
        </div>
      </header>

      <main className="wrap layout">
        <div className="left">
          <QuestionCard
            answers={answers}
            active={active}
            results={results}
            effect={effect}
            headingRef={questionRef}
            onAnswer={answer}
            onOpen={openQuestion}
            onShowBatch={() => focusHeading(batchRef.current)}
          />
          <Steps answers={answers} active={active} effect={effect} onOpen={openQuestion} />
        </div>
        <Batch results={results} effect={effect} headingRef={batchRef} onOpen={openQuestion} />
      </main>

      <footer className="wrap foot">
        Built by Wali Ahed Hussain · <a href="https://wali.codes">wali.codes</a>
      </footer>
    </>
  )
}

function focusHeading(heading: HTMLElement | null) {
  if (!heading) return
  heading.focus({ preventScroll: true })
  // Scrolls only when the heading is out of view; smoothness is set in CSS.
  heading.scrollIntoView({ block: 'nearest' })
}
