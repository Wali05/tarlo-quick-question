import type { RefObject } from 'react'
import type { Effect } from './App.tsx'
import {
  OUTCOME_LABEL,
  daysAgo,
  daysBetween,
  summarize,
  type Outcome,
  type QuestionId,
  type Result,
} from './rules.ts'
import { NEXT_BATCH, QUESTIONS, RUN_DATE } from './sample.ts'

interface Props {
  results: Result[]
  effect: Effect | null
  headingRef: RefObject<HTMLHeadingElement | null>
  onOpen: (question: QuestionId) => void
}

const COLUMNS = ['Invoice', 'Subcontractor', 'Project', 'Status', 'Amount', 'Last reminded', 'Outcome']

const money = (amount: number) =>
  amount === 0 ? '$0' : `$${amount.toString().replace(/\B(?=(\d{3})+$)/g, ',')}`

export function Batch({ results, effect, headingRef, onOpen }: Props) {
  const changedFrom = new Map(effect?.changes.map((c) => [c.id, c.from]))
  const needsYou = results.filter((r) => r.outcome === 'ask')

  return (
    <section className="card batch" aria-labelledby="batch-heading">
      <div className="batch-head">
        <div>
          <h2 id="batch-heading" ref={headingRef} tabIndex={-1}>
            Next week’s batch
          </h2>
          <p className="muted">Sample run for Friday, Jan 15. Nothing is sent.</p>
        </div>
        <p className="count" role="status">
          {summarize(results)}
        </p>
      </div>

      {/* Explicit roles keep table semantics when CSS turns rows into cards. */}
      <table role="table" aria-labelledby="batch-heading">
        <thead role="rowgroup">
          <tr role="row">
            {COLUMNS.map((c) => (
              <th key={c} role="columnheader" scope="col" className={c === 'Amount' ? 'num-col' : undefined}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {NEXT_BATCH.map((invoice, i) => {
            const result = results[i]!
            const from = changedFrom.get(invoice.id)
            return (
              <tr
                key={from ? `${invoice.id}-${effect!.stamp}` : invoice.id}
                role="row"
                className={from ? 'changed' : undefined}
              >
                <th role="rowheader" scope="row" className="c-id">
                  {invoice.id}
                </th>
                <td role="cell" className="c-sub">{invoice.subcontractor}</td>
                <td role="cell" className="c-project">{invoice.project}</td>
                <td role="cell" className="c-status">
                  <span className={invoice.status === 'On hold' ? 'hold' : undefined}>
                    {invoice.status}
                  </span>
                </td>
                <td role="cell" className="c-amount num-col">{money(invoice.amount)}</td>
                <td role="cell" className="c-last">
                  <span className="card-label" aria-hidden="true">Last reminded </span>
                  {invoice.lastReminded
                    ? daysAgo(daysBetween(invoice.lastReminded, RUN_DATE))
                    : 'Never'}
                </td>
                <td role="cell" className="c-outcome">
                  <span className="outcome-line">
                    <Pill outcome={result.outcome} />
                    {from && <span className="was">was {OUTCOME_LABEL[from]}</span>}
                  </span>
                  <span className="reason">{result.reasons.join('. ')}</span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <div className="needs">
        <h3>Needs you{needsYou.length > 0 && ` (${needsYou.length})`}</h3>
        {needsYou.length === 0 ? (
          <p className="muted">Nothing. These rules settle every invoice in this batch.</p>
        ) : (
          <ul>
            {QUESTIONS.map((q) => {
              // List each invoice once, under the first rule that needs a person.
              const ids = needsYou.filter((r) => r.askedBy[0] === q.id).map((r) => r.id)
              if (ids.length === 0) return null
              return (
                <li key={q.id}>
                  <span className="needs-topic">{q.topic}</span>
                  <span className="needs-ids">{ids.join(', ')}</span>
                  <button type="button" className="link" onClick={() => onOpen(q.id)}>
                    Open question<span className="sr"> about {q.topic}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}

function Pill({ outcome }: { outcome: Outcome }) {
  return <span className={`pill ${outcome}`}>{OUTCOME_LABEL[outcome]}</span>
}
