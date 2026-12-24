/**
 * Pure rule logic. No clock, no randomness, no network, no DOM:
 * the same invoices, answers and run date always give the same result.
 */

export type QuestionId = 'zero' | 'hold' | 'wait'

export interface Answers {
  zero: 'always' | 'once' | 'ask' | null
  hold: 'pause' | 'remind' | 'ask' | null
  wait: '3' | '7' | 'ask' | null
}

export interface Invoice {
  id: string
  subcontractor: string
  project: string
  status: 'Active' | 'On hold'
  amount: number
  /** ISO date (YYYY-MM-DD), or null if never reminded. */
  lastReminded: string | null
}

export type Outcome = 'remind' | 'skip' | 'ask'

export interface Result {
  id: string
  outcome: Outcome
  /** Short fragments explaining the outcome. */
  reasons: string[]
  /** Which rules sent this invoice to a person. Empty unless outcome is "ask". */
  askedBy: QuestionId[]
}

export interface Change {
  id: string
  from: Outcome
  to: Outcome
}

export const QUESTION_IDS: readonly QuestionId[] = ['zero', 'hold', 'wait']

export const NO_ANSWERS: Readonly<Answers> = { zero: null, hold: null, wait: null }

/** The $0 invoice that was skipped in the sample recording. */
export const RECORDED_ZERO_INVOICE = 'INV-1042'

export const OUTCOME_LABEL: Record<Outcome, string> = {
  remind: 'Remind',
  skip: 'Skip',
  ask: 'Ask me',
}

const DAY_MS = 86_400_000

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS)
}

export function daysAgo(days: number): string {
  if (days === 0) return 'today'
  return days === 1 ? '1 day ago' : `${days} days ago`
}

/** What one rule says about one invoice. `null` means the rule doesn't apply. */
type Verdict = { effect: 'skip' | 'ask' | 'pass'; reason: string } | null

function checkZero(invoice: Invoice, answer: Answers['zero']): Verdict {
  if (invoice.amount !== 0) return null
  switch (answer) {
    case null:
      return { effect: 'ask', reason: '$0 amount, question 1 is open' }
    case 'ask':
      return { effect: 'ask', reason: '$0 amount, you decide' }
    case 'always':
      return { effect: 'skip', reason: '$0 amount' }
    case 'once':
      return invoice.id === RECORDED_ZERO_INVOICE
        ? { effect: 'skip', reason: 'The one $0 invoice you chose to skip' }
        : { effect: 'pass', reason: `$0, but only ${RECORDED_ZERO_INVOICE} is skipped` }
  }
}

function checkHold(invoice: Invoice, answer: Answers['hold']): Verdict {
  if (invoice.status !== 'On hold') return null
  switch (answer) {
    case null:
      return { effect: 'ask', reason: 'Project on hold, question 2 is open' }
    case 'ask':
      return { effect: 'ask', reason: 'Project on hold, you decide' }
    case 'pause':
      return { effect: 'skip', reason: 'Project on hold' }
    case 'remind':
      return { effect: 'pass', reason: 'Project on hold, reminding anyway' }
  }
}

function checkWait(invoice: Invoice, answer: Answers['wait'], runDate: string): Verdict {
  if (invoice.lastReminded === null) return null
  const days = daysBetween(invoice.lastReminded, runDate)
  const when = `Reminded ${daysAgo(days)}`
  switch (answer) {
    case null:
      return { effect: 'ask', reason: `${when}, question 3 is open` }
    case 'ask':
      return { effect: 'ask', reason: `${when}, you decide` }
    case '3':
    case '7':
      return days < Number(answer)
        ? { effect: 'skip', reason: `${when}, inside the ${answer}-day wait` }
        : { effect: 'pass', reason: `${when}, ${answer}-day wait is over` }
  }
}

/**
 * Precedence, independent of the order questions were answered in:
 *   1. any rule says skip  -> Skip
 *   2. any rule says ask, or is still unanswered -> Ask me
 *   3. otherwise -> Remind
 */
export function evaluate(invoice: Invoice, answers: Answers, runDate: string): Result {
  const verdicts = [
    { question: 'zero' as const, verdict: checkZero(invoice, answers.zero) },
    { question: 'hold' as const, verdict: checkHold(invoice, answers.hold) },
    { question: 'wait' as const, verdict: checkWait(invoice, answers.wait, runDate) },
  ]
  const reasonsFor = (effect: 'skip' | 'ask' | 'pass') =>
    verdicts.flatMap(({ verdict }) => (verdict?.effect === effect ? [verdict.reason] : []))

  const skips = reasonsFor('skip')
  if (skips.length > 0) return { id: invoice.id, outcome: 'skip', reasons: skips, askedBy: [] }

  const asks = reasonsFor('ask')
  if (asks.length > 0) {
    const askedBy = verdicts.flatMap((v) => (v.verdict?.effect === 'ask' ? [v.question] : []))
    return { id: invoice.id, outcome: 'ask', reasons: asks, askedBy }
  }

  const passes = reasonsFor('pass')
  return {
    id: invoice.id,
    outcome: 'remind',
    reasons: passes.length > 0 ? passes : ['First reminder'],
    askedBy: [],
  }
}

export function evaluateBatch(
  invoices: readonly Invoice[],
  answers: Answers,
  runDate: string,
): Result[] {
  return invoices.map((invoice) => evaluate(invoice, answers, runDate))
}

export function diffOutcomes(before: readonly Result[], after: readonly Result[]): Change[] {
  const previous = new Map(before.map((r) => [r.id, r.outcome]))
  return after.flatMap((r) => {
    const from = previous.get(r.id)
    return from !== undefined && from !== r.outcome ? [{ id: r.id, from, to: r.outcome }] : []
  })
}

export function countOutcomes(results: readonly Result[]): Record<Outcome, number> {
  const counts: Record<Outcome, number> = { remind: 0, skip: 0, ask: 0 }
  for (const r of results) counts[r.outcome] += 1
  return counts
}

export function summarize(results: readonly Result[]): string {
  const { remind, skip, ask } = countOutcomes(results)
  return [
    `${remind} ${remind === 1 ? 'reminder' : 'reminders'}`,
    `${skip} skipped`,
    `${ask} ${ask === 1 ? 'needs' : 'need'} you`,
  ].join(', ')
}

export function isComplete(answers: Answers): boolean {
  return QUESTION_IDS.every((id) => answers[id] !== null)
}

/** The plain-English rule an answer produces. */
export function ruleText(question: QuestionId, answers: Answers): string {
  switch (question) {
    case 'zero':
      switch (answers.zero) {
        case null:
          return '$0 invoices: not sure yet.'
        case 'always':
          return 'Always skip $0 invoices.'
        case 'once':
          return `Skip ${RECORDED_ZERO_INVOICE} only. Treat other $0 invoices like any other.`
        case 'ask':
          return 'Ask me about each $0 invoice.'
      }
    case 'hold':
      switch (answers.hold) {
        case null:
          return 'On hold projects: not sure yet.'
        case 'pause':
          return 'Pause reminders for every On hold project.'
        case 'remind':
          return 'Send reminders even when the project is On hold.'
        case 'ask':
          return 'Ask me when a project is On hold.'
      }
    case 'wait':
      switch (answers.wait) {
        case null:
          return 'Wait between reminders: not sure yet.'
        case 'ask':
          return 'Ask me before reminding anyone a second time.'
        default:
          return `Wait at least ${answers.wait} days before reminding again.`
      }
  }
}
