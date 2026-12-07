import { formatMoney, type CurrencyCode } from '@her-space/domain'
import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { StatusChip } from '@/kit'
import { blankItem, daysBetween, isDateKey, itemsIn, relativeDay, shortDate, todayKey, type Item } from '@/model'
import { cancelReminder } from '@/reminders'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { stripMeta } from '@/hooks'
import { Action, ErrorState, ListGroup, LoadingState, Row, Screen, Small, TextAction } from '@/ui'

// BIZ-13 Payment reminders. Notes to herself about money owed. Nothing is sent to a customer and no invoice is made.
export default function Owed() {
  const p = usePalette()
  const { status, reload, items, people, save, notify } = useStore()
  const [paid, setPaid] = useState(false)

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Money owed' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Money owed' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const today = todayKey()
  const all = itemsIn(items, 'biz-owed')
  const waiting = all.filter((i) => !i.done).sort(byDue)
  const settled = all.filter((i) => i.done).sort((a, b) => (b.fields.paidOn ?? '').localeCompare(a.fields.paidOn ?? ''))
  const list = paid ? settled : waiting
  const totals = totalsText(waiting)
  const nameOf = (i: Item) => people.find((x) => x.id === i.personId)?.name || i.fields.who || ''

  const markPaid = async (i: Item) => {
    await save('item', { ...stripMeta(i), done: true, fields: { ...i.fields, paidOn: today } }, i.id)
    await cancelReminder(i.id)
    notify('Marked as paid')
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Money owed' }} />
      <Small>These are reminders for you only. Nothing is sent to your customers and no invoices are made.</Small>
      <View style={{ flexDirection: 'row', gap: space.s }}>
        <StatusChip label="Waiting" count={waiting.length} selected={!paid} onPress={() => setPaid(false)} />
        <StatusChip label="Paid" count={settled.length} selected={paid} onPress={() => setPaid(true)} />
      </View>

      {!paid && totals ? (
        <View style={{ gap: space.xs }}>
          <Text style={[type.small, { color: p.muted }]}>Still waiting, from the amounts you entered</Text>
          <Text style={[type.cardTitle, { color: p.ink, fontVariant: ['tabular-nums'] }]}>{totals}</Text>
        </View>
      ) : null}

      <Action icon="plus" onPress={() => router.push('/life/business/owed/edit' as Href)}>
        Add money owed
      </Action>

      {list.length ? (
        <ListGroup>
          {list.map((i, n) => (
            <Row
              key={i.id}
              first={n === 0}
              icon={i.done ? 'check' : 'clock'}
              title={i.name || 'Untitled'}
              subtitle={subtitle(i, nameOf(i), today)}
              onPress={() => router.push(`/life/business/owed/edit?id=${i.id}` as Href)}
              right={
                i.done ? undefined : (
                  <TextAction onPress={() => markPaid(i)}>Mark paid</TextAction>
                )
              }
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{paid ? 'Nothing marked as paid' : 'Nothing waiting'}</Text>
          <Small>
            {paid
              ? 'Amounts you mark as paid are kept here.'
              : 'Add what a customer owes you, the amount and the date you want it by. Nothing is filled in for you.'}
          </Small>
        </View>
      )}
    </Screen>
  )
}

function byDue(a: Item, b: Item) {
  const da = isDateKey(a.until) ? a.until : '9999-12-31'
  const db = isDateKey(b.until) ? b.until : '9999-12-31'
  return da.localeCompare(db) || a.name.localeCompare(b.name)
}

function subtitle(i: Item, who: string, today: string) {
  const parts: string[] = []
  if (who) parts.push(who)
  if (i.amountMinor !== null) parts.push(formatMoney({ amountMinor: i.amountMinor, currency: i.currency }))
  if (i.done) {
    if (isDateKey(i.fields.paidOn ?? '')) parts.push(`Paid ${shortDate(i.fields.paidOn)}`)
    else parts.push('Paid')
  } else if (isDateKey(i.until)) {
    parts.push(daysBetween(today, i.until) < 0 ? `Due date passed on ${shortDate(i.until)}` : `Due ${relativeDay(i.until, today)}`)
  } else parts.push('No due date')
  return parts.join(' · ')
}

// Exact integer totals, one per currency. Currencies are never added together.
function totalsText(waiting: Item[]) {
  const totals = new Map<CurrencyCode, number>()
  for (const i of waiting) if (i.amountMinor !== null) totals.set(i.currency, (totals.get(i.currency) ?? 0) + i.amountMinor)
  return [...totals].map(([currency, amountMinor]) => formatMoney({ amountMinor, currency })).join(' and ')
}

void blankItem
