import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseCaptureAmount } from './capture-amount.ts'

test('space thousands and comma decimal', () => {
  assert.deepEqual(parseCaptureAmount('Total N$1 250,00', 'NAD'), { amountMinor: 125000, currency: 'NAD' })
})
test('dot decimal and symbol currency', () => {
  assert.deepEqual(parseCaptureAmount('R 120.50', 'ZAR'), { amountMinor: 12050, currency: 'ZAR' })
})
test('no amount returns null', () => {
  assert.equal(parseCaptureAmount('thank you for shopping', 'NAD'), null)
})
test('spoken number words return null', () => {
  assert.equal(parseCaptureAmount('two hundred fifty', 'NAD'), null)
})
test('comma thousands with dot decimal', () => {
  assert.deepEqual(parseCaptureAmount('$1,250.50', 'NAD'), { amountMinor: 125050, currency: 'USD' })
})
test('currency code and fallback', () => {
  assert.deepEqual(parseCaptureAmount('EUR 12', 'NAD'), { amountMinor: 1200, currency: 'EUR' })
  assert.deepEqual(parseCaptureAmount('paid 45.5 for lunch', 'ZAR'), { amountMinor: 4550, currency: 'ZAR' })
})
test('a third decimal digit is unclear, so null', () => {
  assert.equal(parseCaptureAmount('1.250', 'NAD'), null)
  assert.equal(parseCaptureAmount('1234.567', 'NAD'), null)
})
test('prefers the number next to a currency marker', () => {
  assert.deepEqual(parseCaptureAmount('Qty 2 Total R 120.50', 'NAD'), { amountMinor: 12050, currency: 'ZAR' })
  assert.deepEqual(parseCaptureAmount('2026-12-06 R 45', 'NAD'), { amountMinor: 4500, currency: 'ZAR' })
})
test('several unmarked numbers return null', () => {
  assert.equal(parseCaptureAmount('Qty 2 total 120.50', 'NAD'), null)
})
