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
