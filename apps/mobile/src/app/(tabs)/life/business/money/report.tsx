import { formatMoney } from '@her-space/domain'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { BIZ_ENTRY, entriesInMonth, isMonthKey, monthLabel, monthTotals, shiftMonth } from '@/features/biz-money'
import { isDateKey, itemsIn, todayKey } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { ErrorState, IconButton, ListGroup, LoadingState, Row, Screen, SectionHead, Small } from '@/ui'

// BIZ-12 monthly report. Sums only entries she recorded, per currency. No tax, VAT, profit, forecast or export.
export default function BusinessMoneyReport() {
  const p = usePalette()
  const { month: monthParam } = useLocalSearchParams<{ month?: string }>()
  const { status, reload, items } = useStore()
  const [month, setMonth] = useState(isMonthKey(monthParam) ? monthParam : todayKey().slice(0, 7))

  const title = 'Monthly report'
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
        <LoadingState rows={3} />
      </Screen>
    )

  const inMonth = entriesInMonth(itemsIn(items, BIZ_ENTRY).filter((e) => isDateKey(e.date)), month)
  const totals = monthTotals(inMonth)
  const money = (amountMinor: number, currency: Parameters<typeof formatMoney>[0]['currency']) => formatMoney({ amountMinor, currency })
  const figure = [type.cardTitle, { color: p.ink, fontVariant: ['tabular-nums' as const] }]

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
      <Small>Built only from the entries you recorded for this month. Currencies are never added together.</Small>

      {totals.length ? (
        totals.map((t) => (
          <View key={t.currency} style={{ gap: space.m }}>
            <SectionHead title={t.currency} />
            <ListGroup>
              <Row first title="Total income" right={<Text style={figure}>{money(t.income, t.currency)}</Text>} />
              <Row title="Total expenses" right={<Text style={figure}>{money(t.expenses, t.currency)}</Text>} />
              <Row title="Income minus expenses" right={<Text style={figure}>{money(t.difference, t.currency)}</Text>} />
            </ListGroup>
            <SectionHead title={`Expenses by category, ${t.currency}`} />
            {t.byCategory.length ? (
              <ListGroup>
                {t.byCategory.map((c, i) => (
                  <Row
                    key={c.category}
                    first={i === 0}
                    title={c.category}
                    right={<Text style={figure}>{money(c.amountMinor, t.currency)}</Text>}
                  />
                ))}
              </ListGroup>
            ) : (
              <Small>No expenses recorded in {t.currency} this month.</Small>
            )}
          </View>
        ))
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{`No entries for ${monthLabel(month)}`}</Text>
          <Small>Add expenses and income on the money screen. This report stays empty until you do.</Small>
        </View>
      )}
    </Screen>
  )
}
