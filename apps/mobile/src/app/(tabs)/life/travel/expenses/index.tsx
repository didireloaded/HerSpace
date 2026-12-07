import { formatMoney } from '@her-space/domain'
import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { expenseCollection, totalsByCurrency } from '@/features/travel-expenses'
import { itemsIn, longDate } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, Choices, ErrorState, ListGroup, LoadingState, Row, Screen, Small } from '@/ui'

// TRAVEL-04 Travel expense organiser. Lists what she typed per trip and sums it per currency. No conversion, rates or budgets.
export default function TravelExpenses() {
  const p = usePalette()
  const { trip: tripParam } = useLocalSearchParams<{ trip?: string }>()
  const { status, reload, projects, items } = useStore()
  const [picked, setPicked] = useState(tripParam ?? '')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Trip expenses' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Trip expenses' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const trips = projects.filter((t) => t.kind === 'trip')
  if (!trips.length)
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Trip expenses' }} />
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>No trips yet</Text>
          <Small>Add a trip first, then come back to record what you spend on it. Nothing is filled in for you.</Small>
        </View>
      </Screen>
    )

  const trip = trips.find((t) => t.id === picked) ?? trips[0]!
  const labels = Object.fromEntries(trips.map((t) => [t.id, (t.title || 'Untitled trip') + (t.archived ? ' (archived)' : '')]))
  const expenses = itemsIn(items, expenseCollection)
    .filter((e) => e.refId === trip.id)
    .sort((a, b) => b.date.localeCompare(a.date))
  const totals = totalsByCurrency(expenses)

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Trip expenses' }} />
      <Choices label="Trip" options={trips.map((t) => t.id)} labels={labels} value={trip.id} onChange={setPicked} />

      <Action icon="plus" onPress={() => router.push(`/life/travel/expenses/edit?trip=${trip.id}` as Href)}>
        Add expense
      </Action>

      {totals.map((t) => (
        <View key={t.currency} style={{ gap: space.xs }}>
          <Text style={[type.small, { color: p.muted }]}>Total in {t.currency}</Text>
          <Text style={[type.cardTitle, { color: p.ink, fontVariant: ['tabular-nums'] }]}>{formatMoney(t.total)}</Text>
          {t.byCategory.map((c) => (
            <Text key={c.category} style={[type.small, { color: p.muted, fontVariant: ['tabular-nums'] }]}>
              {c.category}: {formatMoney(c.total)}
            </Text>
          ))}
        </View>
      ))}
      {totals.length > 1 ? <Small>Currencies are kept apart. Nothing is converted.</Small> : null}

      {expenses.length ? (
        <ListGroup>
          {expenses.map((e) => (
            <Row
              key={e.id}
              icon="tag"
              title={e.name || 'Untitled expense'}
              subtitle={[e.date ? longDate(e.date) : '', e.status, e.fields.paidWith ?? ''].filter(Boolean).join(' · ')}
              right={
                e.amountMinor != null ? (
                  <Text style={[type.rowTitle, { color: p.ink, fontVariant: ['tabular-nums'] }]}>
                    {formatMoney({ amountMinor: e.amountMinor, currency: e.currency })}
                  </Text>
                ) : undefined
              }
              onPress={() => router.push(`/life/travel/expenses/edit?trip=${trip.id}&id=${e.id}` as Href)}
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>No expenses for this trip</Text>
          <Small>Add what you spend, in the currency you paid. Nothing is filled in for you.</Small>
        </View>
      )}
    </Screen>
  )
}
