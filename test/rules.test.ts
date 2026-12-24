import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  NO_ANSWERS,
  countOutcomes,
  daysBetween,
  diffOutcomes,
  evaluate,
  evaluateBatch,
  isComplete,
  ruleText,
  summarize,
  type Answers,
  type Invoice,
  type Outcome,
} from '../src/rules.ts'
import { NEXT_BATCH, QUESTIONS, RUN_DATE } from '../src/sample.ts'

const ZERO = [null, 'always', 'once', 'ask'] as const
const HOLD = [null, 'pause', 'remind', 'ask'] as const
const WAIT = [null, '3', '7', 'ask'] as const

const ALL: Answers[] = ZERO.flatMap((zero) =>
  HOLD.flatMap((hold) => WAIT.map((wait) => ({ zero, hold, wait }))),
)

const base: Invoice = {
  id: 'INV-1',
  subcontractor: 'Test Sub',
  project: 'Test Project',
  status: 'Active',
  amount: 100,
  lastReminded: null,
}

const outcomes = (answers: Answers) =>
  Object.fromEntries(evaluateBatch(NEXT_BATCH, answers, RUN_DATE).map((r) => [r.id.slice(4), r.outcome]))

test('ordinary invoices are reminded under all 64 rule states', () => {
  for (const answers of ALL) assert.equal(evaluate(base, answers, RUN_DATE).outcome, 'remind')
})

test('$0 rule', () => {
  const cases: [Answers['zero'], Outcome, Outcome][] = [
    // answer, INV-1042 (seen in the recording), any other $0 invoice
    [null, 'ask', 'ask'],
    ['always', 'skip', 'skip'],
    ['once', 'skip', 'remind'],
    ['ask', 'ask', 'ask'],
  ]
  for (const [zero, recorded, other] of cases) {
    const answers = { ...NO_ANSWERS, zero }
    assert.equal(evaluate({ ...base, id: 'INV-1042', amount: 0 }, answers, RUN_DATE).outcome, recorded)
    assert.equal(evaluate({ ...base, amount: 0 }, answers, RUN_DATE).outcome, other)
  }
})

test('On hold rule', () => {
  const cases: [Answers['hold'], Outcome][] = [
    [null, 'ask'],
    ['pause', 'skip'],
    ['remind', 'remind'],
    ['ask', 'ask'],
  ]
  for (const [hold, expected] of cases) {
    assert.equal(evaluate({ ...base, status: 'On hold' }, { ...NO_ANSWERS, hold }, RUN_DATE).outcome, expected)
  }
})

test('wait rule, including the exact boundary day', () => {
  const at = (lastReminded: string, wait: Answers['wait']) =>
    evaluate({ ...base, lastReminded }, { ...NO_ANSWERS, wait }, '2027-01-15').outcome
  assert.equal(at('2027-01-13', '3'), 'skip')
  assert.equal(at('2027-01-12', '3'), 'remind') // exactly 3 days
  assert.equal(at('2027-01-09', '7'), 'skip')
  assert.equal(at('2027-01-08', '7'), 'remind') // exactly 7 days
  assert.equal(at('2026-11-01', 'ask'), 'ask')
  assert.equal(at('2026-11-01', null), 'ask')
})

test('days are counted across month, year and leap boundaries', () => {
  assert.equal(daysBetween('2026-12-30', '2027-01-02'), 3)
  assert.equal(daysBetween('2028-02-28', '2028-03-01'), 2)
})

test('skip beats ask, and ask beats remind, for every combination', () => {
  const tricky: Invoice = { ...base, amount: 0, status: 'On hold', lastReminded: '2027-01-10' } // 5 days
  for (const a of ALL) {
    const skip = a.zero === 'always' || a.hold === 'pause' || a.wait === '7'
    const ask = [a.zero, a.hold, a.wait].some((v) => v === null || v === 'ask')
    const result = evaluate(tricky, a, RUN_DATE)
    assert.equal(result.outcome, skip ? 'skip' : ask ? 'ask' : 'remind', JSON.stringify(a))
    assert.equal(result.askedBy.length > 0, result.outcome === 'ask')
    assert.ok(result.reasons.length > 0)
  }
})

test('sample batch: expected tables', () => {
  assert.deepEqual(outcomes(NO_ANSWERS), {
    1042: 'ask', 1057: 'ask', 1061: 'ask', 1066: 'ask', 1068: 'remind',
    1070: 'ask', 1073: 'ask', 1075: 'ask', 1078: 'remind',
  })
  assert.deepEqual(outcomes({ zero: 'always', hold: 'pause', wait: '7' }), {
    1042: 'skip', 1057: 'skip', 1061: 'remind', 1066: 'skip', 1068: 'remind',
    1070: 'skip', 1073: 'skip', 1075: 'skip', 1078: 'remind',
  })
  assert.deepEqual(outcomes({ zero: 'once', hold: 'remind', wait: '3' }), {
    1042: 'skip', 1057: 'remind', 1061: 'remind', 1066: 'remind', 1068: 'remind',
    1070: 'remind', 1073: 'skip', 1075: 'remind', 1078: 'remind',
  })
})

test('every option of every question changes the rule text and at least one result', () => {
  for (const q of QUESTIONS) {
    const texts = new Set([ruleText(q.id, NO_ANSWERS)])
    const tables = new Set<string>()
    for (const o of q.options) {
      const answers = { ...NO_ANSWERS, [q.id]: o.value } as Answers
      texts.add(ruleText(q.id, answers))
      tables.add(JSON.stringify(outcomes(answers)))
    }
    assert.equal(texts.size, 4)
    assert.equal(tables.size, 3)
  }
})

test('deterministic: same inputs and rules give the same result, in any order, without mutation', () => {
  const snapshot = JSON.stringify(NEXT_BATCH)
  for (const answers of ALL) {
    const first = evaluateBatch(NEXT_BATCH, answers, RUN_DATE)
    assert.deepEqual(evaluateBatch(NEXT_BATCH, { ...answers }, RUN_DATE), first)
    // Row order does not influence any individual result.
    assert.deepEqual(evaluateBatch([...NEXT_BATCH].reverse(), answers, RUN_DATE).reverse(), first)
    // Nor does the order the questions were answered in.
    const reordered: Answers = { wait: answers.wait, hold: answers.hold, zero: answers.zero }
    assert.deepEqual(evaluateBatch(NEXT_BATCH, reordered, RUN_DATE), first)
  }
  assert.equal(JSON.stringify(NEXT_BATCH), snapshot)
})

test('diff, counts, summary and completeness', () => {
  const before = evaluateBatch(NEXT_BATCH, NO_ANSWERS, RUN_DATE)
  const after = evaluateBatch(NEXT_BATCH, { ...NO_ANSWERS, zero: 'always' }, RUN_DATE)
  assert.deepEqual(diffOutcomes(before, before), [])
  assert.deepEqual(diffOutcomes(before, after), [
    { id: 'INV-1042', from: 'ask', to: 'skip' },
    { id: 'INV-1066', from: 'ask', to: 'skip' },
  ])
  assert.deepEqual(countOutcomes(after), { remind: 2, skip: 2, ask: 5 })
  assert.equal(summarize(after), '2 reminders, 2 skipped, 5 need you')
  assert.equal(summarize(after.slice(0, 2)), '0 reminders, 1 skipped, 1 needs you')
  assert.equal(isComplete({ zero: 'ask', hold: 'ask', wait: null }), false)
  assert.equal(isComplete({ zero: 'ask', hold: 'ask', wait: 'ask' }), true)
})
