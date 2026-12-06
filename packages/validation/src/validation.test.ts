import assert from 'node:assert/strict'
import { test } from 'node:test'
import { eventInput, fieldErrors, journalEntryInput, outfitInput, taskInput } from './index.ts'

test('event end must follow start', () => {
  const result = eventInput.safeParse({
    title: 'Braids',
    kind: 'appointment',
    startsAt: '2026-12-06T09:00:00+02:00',
    endsAt: '2026-12-06T08:00:00+02:00',
  })
  assert.equal(result.success, false)
  if (!result.success) assert.equal(fieldErrors(result.error).endsAt, 'End time must be after the start time.')
})

test('blank titles are rejected after trimming', () => {
  assert.equal(taskInput.safeParse({ title: '   ' }).success, false)
})

test('journal entries need a body and a real date', () => {
  assert.equal(journalEntryInput.safeParse({ body: '', entryDate: '2026-12-06' }).success, false)
  assert.equal(journalEntryInput.safeParse({ body: 'Note', entryDate: '2026-02-30' }).success, false)
  assert.equal(journalEntryInput.safeParse({ body: 'Note', entryDate: '2026-12-06' }).success, true)
})

test('outfits need at least one item', () => {
  assert.equal(outfitInput.safeParse({ name: 'Look', itemIds: [] }).success, false)
})
