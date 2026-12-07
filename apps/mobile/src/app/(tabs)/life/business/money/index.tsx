import { formatMoney } from '@her-space/domain'
import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { BIZ_ENTRY, categoryOf, entriesInMonth, isMonthKey, kindOf, monthLabel, shiftMonth, type EntryKind } from '@/features/biz-money'
import { StatusChip } from '@/kit'
import { isDateKey, itemsIn, shortDate, todayKey } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, IconButton, ListGroup, LoadingState, Row, Screen, Small } from '@/ui'

// BIZ-07 business expense tracker. Lists only entries she typed in. Nothing is read from a bank, and no tax or profit is worked out.
export default function BusinessMoney() {
  const p = usePalette()
  const { month: monthParam } = useLocalSearchParams<{ month?: string }>()
  const { status, reload, items } = useStore()
  const [month, setMonth] = useState(isMonthKey(monthParam) ? monthParam : todayKey().slice(0, 7))
  const [filter, setFilter] = useState<EntryKind | 'all'>('all')

  const title = 'Money in and out'
  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title }} />
        <LoadingState rows={4} />
      </Screen>
    )

  const all = itemsIn(items, BIZ_ENTRY)
  const inMonth = entriesInMonth(all.filter((e) => isDateKey(e.date)), month)
  const expenses = inMonth.filter((e) => kindOf(e) === 'expense')
  const income = inMonth.filter((e) => kindOf(e) === 'income')
  const list = (filter === 'all' ? inMonth : filter === 'expense' ? expenses : income)
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date) || a.name.localeCompare(b.name))

  return (
    <Screen>
      <Stack.Screen options={{ title }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton icon="left" label="Previous month" onPress={() => setMonth(shiftMonth(month, -1))} />
        <Text accessibilityRole="header" style={[type.cardTitle, { color: p.ink }]}>
          {monthLabel(month)}
        </Text>
        <IconButton icon="right" label="Next month" onPress={() => setMonth(shiftMonth(month, 1))} />
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
        <StatusChip label="All" count={inMonth.length} selected={filter === 'all'} onPress={() => setFilter('all')} />
        <StatusChip label="Expenses" count={expenses.length} selected={filter === 'expense'} onPress={() => setFilter('expense')} />
        <StatusChip label="Income" count={income.length} selected={filter === 'income'} onPress={() => setFilter('income')} />
      </View>

      <Action icon="plus" onPress={() => router.push('/life/business/money/edit' as Href)}>
        Add entry
      </Action>
      <Action secondary icon="chart" onPress={() => router.push(`/life/business/money/report?month=${month}` as Href)}>
        Monthly report
      </Action>

      {list.length ? (
        <ListGroup>
          {list.map((e) => {
            const cat = categoryOf(e)
            const amount = e.amountMinor === null ? '' : formatMoney({ amountMinor: e.amountMinor, currency: e.currency })
            return (
              <Row
                key={e.id}
                icon={kindOf(e) === 'income' ? 'down' : 'up'}
                title={e.name || 'Untitled entry'}
                subtitle={[kindOf(e) === 'income' ? 'Income' : 'Expense', cat || 'No category', shortDate(e.date)].join(' · ')}
                right={<Text style={[type.rowTitle, { color: p.ink, fontVariant: ['tabular-nums'] }]}>{amount}</Text>}
                onPress={() => router.push(`/life/business/money/edit?id=${e.id}` as Href)}
              />
            )
          })}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>
            {inMonth.length ? 'Nothing in this filter' : `No entries for ${monthLabel(month)}`}
          </Text>
          <Small>
            {inMonth.length
              ? 'Choose All to see every entry this month.'
              : 'Add each business expense or payment you receive, with its date and amount. Nothing is filled in for you.'}
          </Small>
        </View>
      )}
    </Screen>
  )
}
