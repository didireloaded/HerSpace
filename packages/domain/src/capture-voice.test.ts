import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseVoiceNote } from './capture-voice.ts'

test('spent with an amount becomes a purchase draft', () => {
  const [seg] = parseVoiceNote('I spent 250 on a shirt', '2026-12-06', 'NAD')
  assert.equal(seg.kind, 'purchase')
  assert.deepEqual(seg.amount, { amountMinor: 25000, currency: 'NAD' })
  assert.equal(seg.item, 'a shirt')
  assert.equal(seg.date, '2026-12-06')
  assert.deepEqual(seg.flags, [])
})
test('an amount without a purchase verb is a diary line', () => {
  const [seg] = parseVoiceNote('the shirt was 250', '2026-12-06', 'NAD')
  assert.equal(seg.kind, 'diary')
  assert.equal(seg.text, 'the shirt was 250')
})
test('spoken number words are flagged, not converted', () => {
  const [seg] = parseVoiceNote('I bought shoes for two hundred fifty', '2026-12-06', 'NAD')
  assert.equal(seg.kind, 'purchase')
  assert.equal(seg.amount, null)
  assert.ok(seg.flags.includes('amount'))
})
test('remind me becomes a task', () => {
  const [seg] = parseVoiceNote('remind me to pay the electricity bill', '2026-12-06', 'NAD')
  assert.equal(seg.kind, 'task')
  assert.equal(seg.date, null)
})
test('a purchase with no amount stays a purchase and is flagged', () => {
  const [seg] = parseVoiceNote('I bought a lamp', '2026-12-06', 'NAD')
  assert.equal(seg.kind, 'purchase')
  assert.equal(seg.amount, null)
  assert.deepEqual(seg.flags, ['amount'])
})
test('yesterday sets the purchase date', () => {
  const [seg] = parseVoiceNote('I paid N$80 for lunch yesterday', '2026-12-06', 'ZAR')
  assert.equal(seg.kind, 'purchase')
  assert.equal(seg.date, '2026-12-05')
  assert.deepEqual(seg.amount, { amountMinor: 8000, currency: 'NAD' })
})
test('a note splits into several segments', () => {
  const segs = parseVoiceNote('I spent 250 on a shirt, then I need to call mum. It was a good day', '2026-12-06', 'NAD')
  assert.deepEqual(segs.map((s) => s.kind), ['purchase', 'task', 'diary'])
  assert.equal(segs[2].kind === 'diary' && segs[2].text, 'It was a good day')
})
test('a decimal point does not split a segment', () => {
  const segs = parseVoiceNote('I paid 12.50 for coffee', '2026-12-06', 'NAD')
  assert.equal(segs.length, 1)
  assert.deepEqual(segs[0].kind === 'purchase' && segs[0].amount, { amountMinor: 1250, currency: 'NAD' })
})
test('a task keeps a spoken date and empty input gives nothing', () => {
  const [seg] = parseVoiceNote('remind me to renew the licence on 20 Dec 2026', '2026-12-06', 'NAD')
  assert.equal(seg.kind === 'task' && seg.date, '2026-12-20')
  assert.deepEqual(parseVoiceNote('   ', '2026-12-06', 'NAD'), [])
})
