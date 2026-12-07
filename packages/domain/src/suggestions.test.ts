import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildSuggestions, emptyLearned, kindMuted, parseLearned, recordOutcome, type SuggestInput } from './suggestions.ts'

const base: SuggestInput = {
  today: '2026-12-07',
  tomorrow: '2026-12-08',
  spaces: { wardrobe: true, goals: true },
  tasks: [],
  plans: [],
  outfits: [],
  outfitPlans: [],
  goals: [],
  learned: emptyLearned,
}
const task = (id: string, due: string, extra: Partial<SuggestInput['tasks'][number]> = {}) => ({ id, title: `Task ${id}`, done: false, due, repeat: 'none', archived: false, ...extra })

test('nothing is suggested from an empty space', () => {
  assert.deepEqual(buildSuggestions(base), [])
})

test('an outfit is suggested when tomorrow has a plan, outfits exist and none is planned', () => {
  const input = { ...base, outfits: [{ archived: false }], plans: [{ title: 'Dinner', date: '2026-12-08', time: '19:00', kind: 'event' }] }
  const [s] = buildSuggestions(input)
  assert.equal(s?.kind, 'outfit')
  assert.equal(s?.target, '2026-12-08')
  assert.equal(s?.reason, 'Dinner is tomorrow and no outfit is planned')
})

test('the outfit reason names the earliest plan tomorrow', () => {
  const plans = [
    { title: 'Dinner', date: '2026-12-08', time: '19:00', kind: 'event' },
    { title: 'Dentist', date: '2026-12-08', time: '08:30', kind: 'appointment' },
  ]
  assert.match(buildSuggestions({ ...base, outfits: [{ archived: false }], plans })[0]!.reason, /^Dentist /)
})

test('no outfit suggestion without outfits, with one already planned, for routines, or with wardrobe off', () => {
  const plans = [{ title: 'Dinner', date: '2026-12-08', time: '19:00', kind: 'event' }]
  const ready = { ...base, outfits: [{ archived: false }], plans }
  assert.deepEqual(buildSuggestions({ ...ready, outfits: [] }), [])
  assert.deepEqual(buildSuggestions({ ...ready, outfits: [{ archived: true }] }), [])
  assert.deepEqual(buildSuggestions({ ...ready, outfitPlans: [{ date: '2026-12-08' }] }), [])
  assert.deepEqual(buildSuggestions({ ...ready, plans: [{ ...plans[0]!, kind: 'routine' }] }), [])
  assert.deepEqual(buildSuggestions({ ...ready, plans: [{ ...plans[0]!, date: '2026-12-09' }] }), [])
  assert.deepEqual(buildSuggestions({ ...ready, spaces: { wardrobe: false, goals: true } }), [])
})

test('the oldest one-off task at least seven days overdue is suggested', () => {
  const tasks = [task('a', '2026-11-30'), task('b', '2026-11-20'), task('c', '2026-12-01')]
  const [s] = buildSuggestions({ ...base, tasks })
  assert.equal(s?.kind, 'stale-task')
  assert.equal(s?.target, 'b')
  assert.equal(s?.reason, 'It was due 17 days ago and is your oldest open task')
})

test('tasks under seven days overdue, done, archived, undated or repeating are left alone', () => {
  const tasks = [
    task('a', '2026-12-01'),
    task('b', '2026-11-01', { done: true }),
    task('c', '2026-11-01', { archived: true }),
    task('d', ''),
    task('e', '2026-11-01', { repeat: 'daily' }),
  ]
  assert.deepEqual(buildSuggestions({ ...base, tasks }), [])
  assert.equal(buildSuggestions({ ...base, tasks: [task('f', '2026-11-30')] }).length, 1)
})

test('a goal with no steps is suggested, only when goals are on', () => {
  const goals = [
    { id: 'g1', title: 'Save for a trip', archived: false, steps: 0 },
    { id: 'g2', title: 'Run 5 km', archived: false, steps: 2 },
    { id: 'g3', title: 'Archived', archived: true, steps: 0 },
  ]
  const [s, ...rest] = buildSuggestions({ ...base, goals })
  assert.equal(s?.target, 'g1')
  assert.equal(rest.length, 0)
  assert.deepEqual(buildSuggestions({ ...base, goals, spaces: { wardrobe: true, goals: false } }), [])
})

test('order is outfit, then stale task, then goal', () => {
  const input = {
    ...base,
    outfits: [{ archived: false }],
    plans: [{ title: 'Dinner', date: '2026-12-08', time: '19:00', kind: 'event' }],
    tasks: [task('a', '2026-11-01')],
    goals: [{ id: 'g1', title: 'Goal', archived: false, steps: 0 }],
  }
  assert.deepEqual(buildSuggestions(input).map((s) => s.kind), ['outfit', 'stale-task', 'goal-step'])
})

test('a dismissed suggestion stays hidden and the next one shows', () => {
  const input = { ...base, tasks: [task('a', '2026-11-01')], goals: [{ id: 'g1', title: 'Goal', archived: false, steps: 0 }] }
  const first = buildSuggestions(input)[0]!
  const learned = recordOutcome(emptyLearned, first, 'dismissed')
  assert.deepEqual(buildSuggestions({ ...input, learned }).map((s) => s.kind), ['goal-step'])
  assert.deepEqual(learned.counts['stale-task'], { used: 0, dismissed: 1 })
})

test('a kind dismissed three times and never used stops appearing; one use keeps it', () => {
  let learned = emptyLearned
  for (const id of ['a', 'b', 'c']) learned = recordOutcome(learned, { key: `stale-task:${id}:x`, kind: 'stale-task' }, 'dismissed')
  assert.equal(kindMuted(learned, 'stale-task'), true)
  assert.deepEqual(buildSuggestions({ ...base, tasks: [task('z', '2026-11-01')], learned }), [])
  const used = recordOutcome(learned, { key: 'stale-task:d:x', kind: 'stale-task' }, 'used')
  assert.equal(kindMuted(used, 'stale-task'), false)
})

test('the hidden list keeps only the latest fifty keys', () => {
  let learned = emptyLearned
  for (let i = 0; i < 60; i++) learned = recordOutcome(learned, { key: `goal-step:${i}`, kind: 'goal-step' }, 'used')
  assert.equal(learned.hidden.length, 50)
  assert.equal(learned.hidden[0], 'goal-step:10')
})

test('stored learning survives a round trip and bad text reads as nothing learned', () => {
  const learned = recordOutcome(emptyLearned, { key: 'outfit:2026-12-08', kind: 'outfit' }, 'used')
  assert.deepEqual(parseLearned(JSON.stringify(learned)), learned)
  assert.deepEqual(parseLearned(undefined), emptyLearned)
  assert.deepEqual(parseLearned('not json'), emptyLearned)
  assert.deepEqual(parseLearned('{"counts":{"outfit":{"used":-2,"dismissed":"x"},"other":{"used":1}},"hidden":[1,"k"]}'), {
    counts: { outfit: { used: 0, dismissed: 0 } },
    hidden: ['k'],
  })
})
