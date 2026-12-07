import { formatMoney } from '@her-space/domain'
import { router, Stack, type Href } from 'expo-router'
import { Text, View } from 'react-native'
import { itemsIn } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, Row, Screen, Small } from '@/ui'

// BIZ-14 saved price calculations. Lists what she saved; it never suggests a rate, markup or price.
export default function PricingList() {
  const p = usePalette()
  const { status, reload, items } = useStore()

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Service pricing' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Service pricing' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const list = itemsIn(items, 'biz-price').slice().sort((a, b) => a.name.localeCompare(b.name))

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Service pricing' }} />
      <Small>Arithmetic on your own numbers, not advice. Tax is not included.</Small>
      <Action icon="plus" onPress={() => router.push('/life/business/pricing/edit' as Href)}>
        New calculation
      </Action>
      {list.length ? (
        <ListGroup>
          {list.map((i) => (
            <Row
              key={i.id}
              icon="tag"
              title={i.name || 'Untitled service'}
              subtitle={i.amountMinor === null ? 'No price saved' : `Price ${formatMoney({ amountMinor: i.amountMinor, currency: i.currency })}`}
              onPress={() => router.push(`/life/business/pricing/edit?id=${i.id}` as Href)}
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>No calculations yet</Text>
          <Small>Enter your hours, hourly rate and costs for a service. Nothing is filled in for you.</Small>
        </View>
      )}
    </Screen>
  )
}
