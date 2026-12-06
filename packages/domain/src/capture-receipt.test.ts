import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseReceiptText } from './capture-receipt.ts'

test('reads merchant, date and total from a typical slip', () => {
  const draft = parseReceiptText(['PICK N PAY', '6 Dec 2026', 'Milk 22.90', 'TOTAL N$1 250,00'], '2026-12-06', 'NAD')
  assert.deepEqual(draft.total, { amountMinor: 125000, currency: 'NAD' })
  assert.equal(draft.date, '2026-12-06')
  assert.equal(draft.merchant, 'PICK N PAY')
  assert.deepEqual(draft.flags, [])
})
test('missing date is flagged, not filled with today', () => {
  const draft = parseReceiptText(['SHOP', 'TOTAL 50.00'], '2026-12-06', 'NAD')
  assert.equal(draft.date, null)
  assert.ok(draft.flags.includes('date'))
})
test('missing total is null and flagged', () => {
  const draft = parseReceiptText(['SHOP', '6 Dec 2026', 'Milk 22.90'], '2026-12-06', 'NAD')
  assert.equal(draft.total, null)
  assert.deepEqual(draft.flags, ['total'])
})
test('missing merchant is null and flagged', () => {
  const draft = parseReceiptText(['12345', '6 Dec 2026', 'TOTAL 5.00'], '2026-12-06', 'NAD')
  assert.equal(draft.merchant, null)
  assert.deepEqual(draft.flags, ['merchant'])
})
test('the last total line wins and a subtotal is not a total', () => {
  const draft = parseReceiptText(['SHOP', 'SUBTOTAL 10.00', 'TOTAL 12.00', 'AMOUNT DUE 15.00'], '2026-12-06', 'NAD')
  assert.deepEqual(draft.total, { amountMinor: 1500, currency: 'NAD' })
})
test('empty input flags every field', () => {
  const draft = parseReceiptText([], '2026-12-06', 'NAD')
  assert.deepEqual(draft, { merchant: null, date: null, total: null, flags: ['merchant', 'date', 'total'] })
})
