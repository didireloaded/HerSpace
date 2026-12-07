import { formatMoney } from '@her-space/domain'
import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { isDateKey, itemsIn, longDate, type Item } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, Row, Screen, Segmented, Small } from '@/ui'

// HOME-09 Utility consumption records. Shows readings she entered and the exact difference between two readings of the same utility and unit. No forecasts, averages, costs or tariffs.
const utilities = ['electricity', 'water', 'gas', 'other'] as const
type Utility = (typeof utilities)[number]
const utilityLabels: Record<Utility, string> = { electricity: 'Electricity', water: 'Water', gas: 'Gas', other: 'Other' }

export default function Meters() {
  const p = usePalette()
  const { status, reload, items } = useStore()
  const [utility, setUtility] = useState<Utility>('electricity')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Meter readings' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Meter readings' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const readings = itemsIn(items, 'reading')
    .filter((r) => r.status === utility && r.quantity !== null)
    .sort(newestFirst)

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Meter readings' }} />
      <Segmented
        label="Utility"
        value={utility}
        onChange={setUtility}
        options={utilities.map((u) => ({ value: u, label: utilityLabels[u] }))}
      />

      <Action icon="plus" onPress={() => router.push(`/life/home/meters/edit?utility=${utility}` as Href)}>
        Add reading
      </Action>

      {readings.length ? (
        <>
          <ListGroup>
            {readings.map((r, i) => (
              <Row
                key={r.id}
                icon="chart"
                title={`${longDate(r.date)}: ${r.quantity}${r.unit ? ` ${r.unit}` : ''}`}
                subtitle={subtitle(r, readings[i + 1])}
                onPress={() => router.push(`/life/home/meters/edit?id=${r.id}` as Href)}
              />
            ))}
          </ListGroup>
          <Text style={[type.small, { color: p.muted }]}>
            Differences are worked out only from readings you entered, using the same unit.
          </Text>
        </>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>No {utilityLabels[utility].toLowerCase()} readings yet</Text>
          <Small>Add a reading from your meter. Nothing is filled in for you and nothing is read from your provider.</Small>
        </View>
      )}
    </Screen>
  )
}

function newestFirst(a: Item, b: Item) {
  return b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
}

function subtitle(r: Item, previous: Item | undefined) {
  const parts: string[] = []
  if (r.amountMinor !== null) parts.push(`Paid ${formatMoney({ amountMinor: r.amountMinor, currency: r.currency })}`)
  const diff = difference(r, previous)
  if (diff.kind === 'used') parts.push(`${diff.text} used since the last reading`)
  else if (diff.kind === 'reset') parts.push('Lower than the last reading, so no difference is shown')
  else if (diff.kind === 'units') parts.push('Unit differs from the last reading, so no difference is shown')
  else parts.push('First reading')
  return parts.join(' · ')
}

type Difference = { kind: 'used'; text: string } | { kind: 'reset' | 'units' | 'none' }

// Readings are typed with at most three decimals, so the subtraction is done on integers.
function difference(r: Item, previous: Item | undefined): Difference {
  if (!previous || r.quantity === null || previous.quantity === null) return { kind: 'none' }
  if (!isDateKey(r.date) || !isDateKey(previous.date)) return { kind: 'none' }
  if (r.unit.trim().toLowerCase() !== previous.unit.trim().toLowerCase()) return { kind: 'units' }
  const now = Math.round(r.quantity * 1000)
  const before = Math.round(previous.quantity * 1000)
  if (now < before) return { kind: 'reset' }
  const value = (now - before) / 1000
  const text = value.toLocaleString('en-GB', { maximumFractionDigits: 3 })
  return { kind: 'used', text: `${text}${r.unit ? ` ${r.unit}` : ''}` }
}
