import type { Answers, Invoice, QuestionId } from './rules.ts'

/** Everything in this file is invented sample data. */

/** Fixed, so results never depend on the day the page is opened. */
export const RUN_DATE = '2027-01-15'

export const NEXT_BATCH: readonly Invoice[] = [
  { id: 'INV-1042', subcontractor: 'Corrigan Vale Drywall', project: 'Alder Court Apartments', status: 'Active', amount: 0, lastReminded: null },
  { id: 'INV-1057', subcontractor: 'Pellworth Electrical', project: 'Quarry Road Depot', status: 'On hold', amount: 18240, lastReminded: null },
  { id: 'INV-1061', subcontractor: 'Tamsin & Rook Roofing', project: 'Northgate School Annex', status: 'Active', amount: 9615, lastReminded: '2027-01-06' },
  { id: 'INV-1066', subcontractor: 'Osterby Glazing', project: 'Northgate School Annex', status: 'Active', amount: 0, lastReminded: null },
  { id: 'INV-1068', subcontractor: 'Hollin Concrete', project: 'Alder Court Apartments', status: 'Active', amount: 42300, lastReminded: null },
  { id: 'INV-1070', subcontractor: 'Marrow Lane Plumbing', project: 'Fenwick Street Clinic', status: 'Active', amount: 13875, lastReminded: '2027-01-10' },
  { id: 'INV-1073', subcontractor: 'Dunmere Steelwork', project: 'Fenwick Street Clinic', status: 'Active', amount: 67120, lastReminded: '2027-01-13' },
  { id: 'INV-1075', subcontractor: 'Kestrel Bay Mechanical', project: 'Millwharf Offices', status: 'On hold', amount: 25480, lastReminded: '2027-01-11' },
  { id: 'INV-1078', subcontractor: 'Larkfield Painting', project: 'Fenwick Street Clinic', status: 'Active', amount: 5940, lastReminded: null },
]

export interface Question<Id extends QuestionId = QuestionId> {
  id: Id
  /** Short name, used in the question picker and on the rule. */
  topic: string
  /** What the recording showed. */
  seen: string
  ask: string
  options: { value: NonNullable<Answers[Id]>; label: string }[]
}

export const QUESTIONS: readonly [Question<'zero'>, Question<'hold'>, Question<'wait'>] = [
  {
    id: 'zero',
    topic: '$0 invoices',
    seen: 'You skipped the $0 invoice INV-1042.',
    ask: 'Always skip $0 invoices, or was that just this one?',
    options: [
      { value: 'always', label: 'Always skip $0' },
      { value: 'once', label: 'Skip only this one' },
      { value: 'ask', label: 'Ask me each time' },
    ],
  },
  {
    id: 'hold',
    topic: 'On hold',
    seen: 'You skipped INV-1057 because its project is On hold.',
    ask: 'Should reminders pause for every On hold project?',
    options: [
      { value: 'pause', label: 'Yes, pause' },
      { value: 'remind', label: 'No, remind anyway' },
      { value: 'ask', label: 'Ask me' },
    ],
  },
  {
    id: 'wait',
    topic: 'Repeat reminders',
    seen: 'You skipped INV-1061, reminded 2 days earlier.',
    ask: 'How long should I wait before reminding again?',
    options: [
      { value: '3', label: '3 days' },
      { value: '7', label: '7 days' },
      { value: 'ask', label: 'Ask me' },
    ],
  },
]
