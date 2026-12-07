import { addMoney, formatMoney, type CurrencyCode } from '@her-space/domain'
import { router, Stack, type Href } from 'expo-router'
import { Text, View } from 'react-native'
import { plural, type Asset } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, Row, Screen, Small } from '@/ui'

// LIFE-10 Valuable belongings. Manual records. Values are only the amounts you enter, never estimates.
export default function Inventory() {
  const p = usePalette()
  const { status, reload, assets } = useStore()

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Belongings' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Belongings' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const sorted = [...assets].sort((a, b) => (a.category || 'Other').localeCompare(b.category || 'Other') || a.name.localeCompare(b.name))
  const entered = enteredText(assets)

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Belongings' }} />
      {assets.length ? (
        <View style={{ gap: space.xs }}>
          <Text style={[type.small, { color: p.muted }]}>{`${plural(assets.length, 'item')}${entered ? ' · values you entered' : ''}`}</Text>
          {entered ? <Text style={[type.cardTitle, { color: p.ink, fontVariant: ['tabular-nums'] }]}>{entered}</Text> : null}
        </View>
      ) : null}

      <Action icon="plus" onPress={() => router.push('/life/admin/asset' as Href)}>
        Add an item
      </Action>

      {sorted.length ? (
        <ListGroup>
          {sorted.map((a) => (
            <Row
              key={a.id}
              icon="package"
              title={a.name || 'Untitled item'}
              subtitle={rowSubtitle(a)}
              onPress={() => router.push(`/life/admin/asset?id=${a.id}` as Href)}
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>No items recorded</Text>
          <Small>Record things worth keeping track of, with where they are and what you paid if you want to.</Small>
        </View>
      )}
    </Screen>
  )
}

function rowSubtitle(a: Asset) {
  const value = a.value === null ? '' : formatMoney({ amountMinor: a.value, currency: a.currency })
  return [a.category || 'No category', a.place || 'No place noted', value].filter(Boolean).join(' · ')
}

// Exact totals of the values you entered, one line per currency. Items without a value are left out.
function enteredText(assets: Asset[]) {
  const totals = new Map<CurrencyCode, number>()
  for (const a of assets) {
    if (a.value === null) continue
    const sum = addMoney({ amountMinor: totals.get(a.currency) ?? 0, currency: a.currency }, { amountMinor: a.value, currency: a.currency })
    totals.set(a.currency, sum.amountMinor)
  }
  return [...totals].map(([currency, amountMinor]) => formatMoney({ amountMinor, currency })).join(' and ')
}
