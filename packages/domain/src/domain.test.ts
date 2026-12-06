import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addMoney, money, parseMoneyInput, splitEvenly } from './money.ts'
import { defaultEnabledModules, modules } from './modules.ts'
import { dayKeyInZone, isDayKey, isTimeOfDay } from './time.ts'

test('module registry matches the 251 screens in the Product Bible', () => {
  assert.equal(modules.length, 22)
  assert.equal(modules.reduce((sum, m) => sum + m.screens, 0), 251)
})

test('no sensitive module is enabled by default', () => {
  for (const key of defaultEnabledModules) {
    assert.equal(modules.find((m) => m.key === key)?.sensitive, false, key)
  }
})

test('splitting money never loses or invents a cent', () => {
  const parts = splitEvenly(money(10_000, 'NAD'), 3)
  assert.deepEqual(parts.map((p) => p.amountMinor), [3334, 3333, 3333])
  assert.equal(parts.reduce((s, p) => s + p.amountMinor, 0), 10_000)
  const negative = splitEvenly(money(-5, 'NAD'), 2)
  assert.equal(negative.reduce((s, p) => s + p.amountMinor, 0), -5)
})

test('money refuses fractions and mixed currencies', () => {
  assert.throws(() => money(10.5, 'NAD'))
  assert.throws(() => addMoney(money(1, 'NAD'), money(1, 'ZAR')))
})

test('money input parsing', () => {
  assert.equal(parseMoneyInput('1 250.50', 'NAD')?.amountMinor, 125_050)
  assert.equal(parseMoneyInput('12,5', 'NAD')?.amountMinor, 1250)
  assert.equal(parseMoneyInput('1.234', 'NAD'), null)
  assert.equal(parseMoneyInput('abc', 'NAD'), null)
})

test('calendar days follow the user time zone', () => {
  // 23:30 UTC on 5 Dec is already 6 Dec in Windhoek (UTC+2).
  assert.equal(dayKeyInZone(new Date('2026-12-05T23:30:00Z'), 'Africa/Windhoek'), '2026-12-06')
  assert.equal(isDayKey('2026-02-30'), false)
  assert.equal(isDayKey('2026-02-28'), true)
  assert.equal(isTimeOfDay('24:00'), false)
  assert.equal(isTimeOfDay('09:30'), true)
})
