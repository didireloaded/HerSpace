import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseVoiceNote, type VoiceSegment } from './capture-voice.ts'

function purchase(seg: VoiceSegment | undefined): Extract<VoiceSegment, { kind: 'purchase' }> {
  if (!seg || seg.kind !== 'purchase') throw new Error(`expected a purchase, got ${seg?.kind}`)
  return seg
}
function task(seg: VoiceSegment | undefined): Extract<VoiceSegment, { kind: 'task' }> {
  if (!seg || seg.kind !== 'task') throw new Error(`expected a task, got ${seg?.kind}`)
  return seg
}
function diary(seg: VoiceSegment | undefined): Extract<VoiceSegment, { kind: 'diary' }> {
  if (!seg || seg.kind !== 'diary') throw new Error(`expected a diary line, got ${seg?.kind}`)
  return seg
}

test('spent with an amount becomes a purchase draft', () => {
  const seg = purchase(parseVoiceNote('I spent 250 on a shirt', '2026-12-06', 'NAD')[0])
  assert.deepEqual(seg.amount, { amountMinor: 25000, currency: 'NAD' })
  assert.equal(seg.item, 'a shirt')
  assert.equal(seg.date, '2026-12-06')
  assert.deepEqual(seg.flags, [])
})
test('an amount without a purchase verb is a diary line', () => {
  const seg = diary(parseVoiceNote('the shirt was 250', '2026-12-06', 'NAD')[0])
  assert.equal(seg.text, 'the shirt was 250')
})
test('spoken number words are flagged, not converted', () => {
  const seg = purchase(parseVoiceNote('I bought shoes for two hundred fifty', '2026-12-06', 'NAD')[0])
  assert.equal(seg.amount, null)
  assert.ok(seg.flags.includes('amount'))
})
test('remind me becomes a task', () => {
  const seg = task(parseVoiceNote('remind me to pay the electricity bill', '2026-12-06', 'NAD')[0])
  assert.equal(seg.date, null)
})
test('a purchase with no amount stays a purchase and is flagged', () => {
  const seg = purchase(parseVoiceNote('I bought a lamp', '2026-12-06', 'NAD')[0])
  assert.equal(seg.amount, null)
  assert.deepEqual(seg.flags, ['amount'])
})
test('yesterday sets the purchase date', () => {
  const seg = purchase(parseVoiceNote('I paid N$80 for lunch yesterday', '2026-12-06', 'ZAR')[0])
  assert.equal(seg.date, '2026-12-05')
  assert.deepEqual(seg.amount, { amountMinor: 8000, currency: 'NAD' })
})
test('a purchase with no date text uses today', () => {
  const seg = purchase(parseVoiceNote('I spent 40 on shoes', '2026-12-06', 'NAD')[0])
  assert.equal(seg.date, '2026-12-06')
  assert.deepEqual(seg.flags, [])
})
test('an explicit date that does not exist is null and flagged, not today', () => {
  const seg = purchase(parseVoiceNote('I spent 40 on shoes on 31 Feb', '2026-12-06', 'NAD')[0])
  assert.equal(seg.date, null)
  assert.ok(seg.flags.includes('date'))
})
test('a spoken relative date we cannot read is flagged, not dated to today', () => {
  for (const note of ['I bought a dress last Friday for 450', 'paid 200 on Monday', 'spent 80 on 2026-12-05']) {
    const seg = purchase(parseVoiceNote(note, '2026-12-06', 'NAD')[0])
    assert.equal(seg.date, null, note)
    assert.ok(seg.flags.includes('date'), note)
  }
})
test('a note splits into several segments', () => {
  const segs = parseVoiceNote('I spent 250 on a shirt, then I need to call mum. It was a good day', '2026-12-06', 'NAD')
  assert.deepEqual(segs.map((s) => s.kind), ['purchase', 'task', 'diary'])
  assert.equal(diary(segs[2]).text, 'It was a good day')
})
test('a decimal point does not split a segment', () => {
  const segs = parseVoiceNote('I paid 12.50 for coffee', '2026-12-06', 'NAD')
  assert.equal(segs.length, 1)
  assert.deepEqual(purchase(segs[0]).amount, { amountMinor: 1250, currency: 'NAD' })
})
test('a task keeps a spoken date and empty input gives nothing', () => {
  const seg = task(parseVoiceNote('remind me to renew the licence on 20 Dec 2026', '2026-12-06', 'NAD')[0])
  assert.equal(seg.date, '2026-12-20')
  assert.deepEqual(parseVoiceNote('   ', '2026-12-06', 'NAD'), [])
})
