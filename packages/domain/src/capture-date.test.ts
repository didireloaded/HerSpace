import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseCaptureDate } from './capture-date.ts'

test('today and yesterday are relative to the reference day', () => {
  assert.equal(parseCaptureDate('today', '2026-12-06'), '2026-12-06')
  assert.equal(parseCaptureDate('yesterday', '2026-12-06'), '2026-12-05')
})
test('yesterday crosses month and year boundaries', () => {
  assert.equal(parseCaptureDate('Yesterday', '2026-01-01'), '2025-12-31')
  assert.equal(parseCaptureDate('yesterday', '2026-03-01'), '2026-02-28')
})
test('day and month without a year use the reference year', () => {
  assert.equal(parseCaptureDate('6 Dec', '2026-12-06'), '2026-12-06')
  assert.equal(parseCaptureDate('3 march', '2026-12-06'), '2026-03-03')
})
test('day, month and year', () => {
  assert.equal(parseCaptureDate('14 February 2025', '2026-12-06'), '2025-02-14')
  assert.equal(parseCaptureDate('Paid on 5 Sept 2024', '2026-12-06'), '2024-09-05')
})
test('DD/MM/YYYY is day first', () => {
  assert.equal(parseCaptureDate('03/04/2026', '2026-12-06'), '2026-04-03')
  assert.equal(parseCaptureDate('Date: 25/12/2025 10:32', '2026-12-06'), '2025-12-25')
})
test('impossible calendar dates return null', () => {
  assert.equal(parseCaptureDate('31/02/2026', '2026-12-06'), null)
  assert.equal(parseCaptureDate('30 Feb', '2026-12-06'), null)
  assert.equal(parseCaptureDate('29 Feb 2026', '2026-12-06'), null)
  assert.equal(parseCaptureDate('12/13/2026', '2026-12-06'), null)
  assert.equal(parseCaptureDate('0 Jan', '2026-12-06'), null)
})
test('leap day is valid in a leap year', () => {
  assert.equal(parseCaptureDate('29 Feb 2028', '2026-12-06'), '2028-02-29')
})
test('unreadable text returns null', () => {
  assert.equal(parseCaptureDate('no date here', '2026-12-06'), null)
  assert.equal(parseCaptureDate('', '2026-12-06'), null)
  assert.equal(parseCaptureDate('last tuesday', '2026-12-06'), null)
})
test('an explicit date beats a relative word', () => {
  assert.equal(parseCaptureDate('Shop today! Date: 25/12/2025', '2026-12-06'), '2025-12-25')
  assert.equal(parseCaptureDate('yesterday 6 Dec 2025', '2026-12-06'), '2025-12-06')
})
test('a time or amount after the month is not a year', () => {
  assert.equal(parseCaptureDate('6 Dec 1430', '2026-12-06'), null)
  assert.equal(parseCaptureDate('6 Dec 0930', '2026-12-06'), null)
  assert.equal(parseCaptureDate('6 Dec 20251', '2026-12-06'), null)
  assert.equal(parseCaptureDate('6 Dec 2025', '2026-12-06'), '2025-12-06')
  assert.equal(parseCaptureDate('6 Dec 14:30', '2026-12-06'), '2026-12-06')
})
test('29 Feb without a year is null when the reference year is not a leap year', () => {
  assert.equal(parseCaptureDate('29 Feb', '2026-12-06'), null)
  assert.equal(parseCaptureDate('29 Feb', '2028-12-06'), '2028-02-29')
})
test('two-digit years are not accepted', () => {
  assert.equal(parseCaptureDate('25/12/25', '2026-12-06'), null)
})
test('an unparsed printed date never falls back to a relative word', () => {
  assert.equal(parseCaptureDate('25/12/25 today', '2026-12-06'), null)
  assert.equal(parseCaptureDate('25/12/25', '2026-12-06'), null)
  assert.equal(parseCaptureDate('31/02/2026 today', '2026-12-06'), null)
  assert.equal(parseCaptureDate('Shop today', '2026-12-06'), '2026-12-06')
})
