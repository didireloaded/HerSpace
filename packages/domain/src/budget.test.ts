import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  budgetStatus,
  daysUntil,
  deadlineItems,
  returnState,
  spentInMonth,
  upcomingDeadlines,
  warrantyState,
  type DeadlineLine,
  type PurchaseLine,
} from './budget.ts'

function line(overrides: Partial<PurchaseLine> & Pick<PurchaseLine, 'date' | 'amountMinor'>): PurchaseLine {
  return { id: 'p', currency: 'NAD', scope: 'personal', ...overrides }
}

test('sums one month and one scope', () => {
  const purchases = [
    line({ id: 'a', date: '2026-03-02', amountMinor: 1_000 }),
    line({ id: 'b', date: '2026-03-15', amountMinor: 250 }),
    line({ id: 'c', date: '2026-04-01', amountMinor: 9_999 }),
  ]
  assert.deepEqual(spentInMonth(purchases, '2026-03', 'personal'), {
    ok: true,
    totalMinor: 1_250,
    currency: 'NAD',
    count: 2,
  })
})

test('the other scope is excluded', () => {
  const purchases = [
    line({ date: '2026-03-02', amountMinor: 1_000, scope: 'personal' }),
    line({ date: '2026-03-03', amountMinor: 700, scope: 'business' }),
  ]
  assert.deepEqual(spentInMonth(purchases, '2026-03', 'business'), {
    ok: true,
    totalMinor: 700,
    currency: 'NAD',
    count: 1,
  })
})

test('boundary days inside and outside the month', () => {
  const purchases = [
    line({ id: 'before', date: '2026-02-28', amountMinor: 100 }),
    line({ id: 'first', date: '2026-03-01', amountMinor: 200 }),
    line({ id: 'last', date: '2026-03-31', amountMinor: 300 }),
    line({ id: 'after', date: '2026-04-01', amountMinor: 400 }),
  ]
  assert.deepEqual(spentInMonth(purchases, '2026-03', 'personal'), {
    ok: true,
    totalMinor: 500,
    currency: 'NAD',
    count: 2,
  })
})

test('empty month returns zero with no currency', () => {
  assert.deepEqual(spentInMonth([], '2026-03', 'personal'), {
    ok: true,
    totalMinor: 0,
    currency: null,
    count: 0,
  })
})

test('mixed currency in the month and scope returns an error, not a sum', () => {
  const purchases = [
    line({ date: '2026-03-02', amountMinor: 1_000, currency: 'NAD' }),
    line({ date: '2026-03-03', amountMinor: 1_000, currency: 'ZAR' }),
  ]
  assert.deepEqual(spentInMonth(purchases, '2026-03', 'personal'), { ok: false, reason: 'mixed_currency' })
})

test('a second currency outside the month or scope does not block the sum', () => {
  const purchases = [
    line({ date: '2026-03-02', amountMinor: 1_000, currency: 'NAD' }),
    line({ date: '2026-04-02', amountMinor: 1_000, currency: 'USD' }),
    line({ date: '2026-03-04', amountMinor: 1_000, currency: 'EUR', scope: 'business' }),
  ]
  assert.deepEqual(spentInMonth(purchases, '2026-03', 'personal'), {
    ok: true,
    totalMinor: 1_000,
    currency: 'NAD',
    count: 1,
  })
})

test('zero is allowed, negative and fractional amounts are rejected', () => {
  assert.deepEqual(spentInMonth([line({ date: '2026-03-02', amountMinor: 0 })], '2026-03', 'personal'), {
    ok: true,
    totalMinor: 0,
    currency: 'NAD',
    count: 1,
  })
  assert.deepEqual(spentInMonth([line({ date: '2026-03-02', amountMinor: -1 })], '2026-03', 'personal'), {
    ok: false,
    reason: 'invalid_amount',
  })
  assert.deepEqual(spentInMonth([line({ date: '2026-03-02', amountMinor: 10.5 })], '2026-03', 'personal'), {
    ok: false,
    reason: 'invalid_amount',
  })
  assert.deepEqual(spentInMonth([line({ date: '2026-03-02', amountMinor: Number.NaN })], '2026-03', 'personal'), {
    ok: false,
    reason: 'invalid_amount',
  })
})

test('unsupported currency and invalid purchase dates are rejected', () => {
  assert.deepEqual(spentInMonth([line({ date: '2026-03-02', amountMinor: 1, currency: 'JPY' })], '2026-03', 'personal'), {
    ok: false,
    reason: 'invalid_currency',
  })
  assert.deepEqual(spentInMonth([line({ date: '2026-02-30', amountMinor: 1 })], '2026-03', 'personal'), {
    ok: false,
    reason: 'invalid_date',
  })
  assert.deepEqual(spentInMonth([], '2026-13', 'personal'), { ok: false, reason: 'invalid_date' })
})

test('budget states: under, at and over', () => {
  assert.deepEqual(budgetStatus(10_000, 'NAD', { totalMinor: 4_000, currency: 'NAD' }), {
    ok: true,
    remainingMinor: 6_000,
    percentUsed: 40,
    state: 'under',
  })
  assert.deepEqual(budgetStatus(10_000, 'NAD', { totalMinor: 10_000, currency: 'NAD' }), {
    ok: true,
    remainingMinor: 0,
    percentUsed: 100,
    state: 'at',
  })
  assert.deepEqual(budgetStatus(10_000, 'NAD', { totalMinor: 12_550, currency: 'NAD' }), {
    ok: true,
    remainingMinor: -2_550,
    percentUsed: 125,
    state: 'over',
  })
})

test('no spend yet is the none state', () => {
  assert.deepEqual(budgetStatus(10_000, 'NAD', { totalMinor: 0, currency: null }), {
    ok: true,
    remainingMinor: 10_000,
    percentUsed: 0,
    state: 'none',
  })
})

test('percentUsed floors and caps at 999', () => {
  // 1 of 3 is 33.33...% and must floor to 33, not round to 33.33 or 34.
  const percentOf = (limit: number, totalMinor: number) => {
    const result = budgetStatus(limit, 'NAD', { totalMinor, currency: 'NAD' })
    assert.equal(result.ok, true)
    return result.ok ? result.percentUsed : -1
  }
  assert.equal(percentOf(300, 100), 33) // 33.33... floors to 33
  assert.equal(percentOf(300, 200), 66) // 66.66... floors to 66
  assert.equal(percentOf(1_000, 1), 0) // 0.1 floors to 0
  assert.equal(percentOf(10, 1_000), 999) // 10000% is capped at 999
})

test('zero, negative, fractional and unsafe limits are rejected', () => {
  for (const limit of [0, -500, 99.5, Number.NaN, Number.MAX_SAFE_INTEGER + 2]) {
    assert.deepEqual(budgetStatus(limit, 'NAD', { totalMinor: 0, currency: null }), {
      ok: false,
      reason: 'invalid_limit',
    }, String(limit))
  }
})

test('currency mismatch and unsupported currency are errors', () => {
  assert.deepEqual(budgetStatus(10_000, 'NAD', { totalMinor: 500, currency: 'ZAR' }), {
    ok: false,
    reason: 'currency_mismatch',
  })
  assert.deepEqual(budgetStatus(10_000, 'JPY', { totalMinor: 0, currency: null }), {
    ok: false,
    reason: 'unsupported_currency',
  })
})

test('spent with no currency but a non-zero total is rejected', () => {
  assert.deepEqual(budgetStatus(10_000, 'NAD', { totalMinor: 500, currency: null }), {
    ok: false,
    reason: 'invalid_spent',
  })
})

test('returnState covers none, open, due soon and passed', () => {
  const today = '2026-12-06'
  assert.equal(returnState('', today), 'none')
  assert.equal(returnState('2026-12-06', today), 'due_soon') // due today
  assert.equal(returnState('2026-12-13', today), 'due_soon') // day 7, inclusive
  assert.equal(returnState('2026-12-14', today), 'open') // day 8
  assert.equal(returnState('2026-12-05', today), 'passed')
})

test('returnState uses calendar days across month and year ends', () => {
  assert.equal(returnState('2027-01-02', '2026-12-28'), 'due_soon') // 5 days
  assert.equal(returnState('2027-01-05', '2026-12-28'), 'open') // 8 days
})

test('warrantyState covers none, open, due soon and passed', () => {
  const today = '2026-12-06'
  assert.equal(warrantyState('', today), 'none')
  assert.equal(warrantyState('2026-12-06', today), 'due_soon')
  assert.equal(warrantyState('2026-12-13', today), 'due_soon')
  assert.equal(warrantyState('2026-12-14', today), 'open')
  assert.equal(warrantyState('2026-06-01', today), 'passed')
})

test('daysUntil is exact across a daylight saving change', () => {
  // Southern Africa has no DST, but a northern-hemisphere DST boundary must not shift the count.
  assert.equal(daysUntil('2026-03-30', '2026-03-01'), 29)
  assert.equal(daysUntil('2026-11-01', '2026-10-25'), 7)
  assert.equal(daysUntil('2026-12-06', '2026-12-06'), 0)
  assert.equal(daysUntil('2026-12-01', '2026-12-06'), -5)
  assert.equal(daysUntil('2028-02-29', '2028-02-28'), 1) // leap day exists
})

test('invalid date strings are rejected with a TypeError', () => {
  assert.throws(() => returnState('2026-02-30', '2026-12-06'), TypeError)
  assert.throws(() => returnState('06/12/2026', '2026-12-06'), /returnBy/)
  assert.throws(() => returnState('2026-12-06', '2026-1-6'), /today/)
  assert.throws(() => warrantyState('2026-12-06T00:00:00Z', '2026-12-06'), TypeError)
  assert.throws(() => warrantyState('', '2026-13-01'), TypeError)
  assert.throws(() => daysUntil('', '2026-12-06'), TypeError)
  assert.throws(() => daysUntil('2026-12-06', 'today'), /today/)
})

const deadlineLines: DeadlineLine[] = [
  { id: 'jeans', name: 'Jeans', returnBy: '2026-12-08', warrantyUntil: '' },
  { id: 'kettle', name: 'Kettle', returnBy: '2026-11-30', warrantyUntil: '2027-12-01' },
  { id: 'lamp', name: 'Lamp', returnBy: '', warrantyUntil: '2026-12-20' },
  { id: 'chair', name: 'Chair', returnBy: '2027-03-01', warrantyUntil: '2026-12-01' },
]

test('deadlineItems lists one kind soonest first and skips purchases without that date', () => {
  const today = '2026-12-06'
  assert.deepEqual(
    deadlineItems(deadlineLines, today, 'return').map((item) => [item.id, item.state, item.daysLeft]),
    [
      ['kettle', 'passed', -6],
      ['jeans', 'due_soon', 2],
      ['chair', 'open', 85],
    ],
  )
  assert.deepEqual(
    deadlineItems(deadlineLines, today, 'warranty').map((item) => [item.id, item.state, item.daysLeft]),
    [
      ['chair', 'passed', -5],
      ['lamp', 'open', 14],
      ['kettle', 'open', 360],
    ],
  )
})

test('upcomingDeadlines returns both kinds within the window, today included, passed dates excluded', () => {
  const today = '2026-12-06'
  assert.deepEqual(
    upcomingDeadlines(deadlineLines, today).map((item) => [item.id, item.kind, item.daysLeft]),
    [['jeans', 'return', 2]],
  )
  assert.deepEqual(
    upcomingDeadlines(deadlineLines, today, 14).map((item) => [item.id, item.kind, item.daysLeft]),
    [
      ['jeans', 'return', 2],
      ['lamp', 'warranty', 14],
    ],
  )
  assert.deepEqual(upcomingDeadlines([], today), [])
})

test('upcomingDeadlines includes a deadline due today', () => {
  const lines: DeadlineLine[] = [{ id: 'today', name: 'Shoes', returnBy: '2026-12-06', warrantyUntil: '' }]
  assert.deepEqual(
    upcomingDeadlines(lines, '2026-12-06').map((item) => [item.id, item.daysLeft]),
    [['today', 0]],
  )
})
