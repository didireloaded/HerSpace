import { router, Stack, type Href } from 'expo-router'
import { Text, View } from 'react-native'
import { isDateKey, itemsIn, longDate, type Item } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, Row, Screen, Small } from '@/ui'

// TRAVEL-13 Loyalty programme tracker. Lists programmes she typed in. It does not connect to any programme, store membership numbers or logins, or convert points to money.
export default function Loyalty() {
  const p = usePalette()
  const { status, reload, items } = useStore()

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Loyalty programmes' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Loyalty programmes' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const list = itemsIn(items, 'programme')
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Loyalty programmes' }} />
      <Small>You type in each balance yourself. Membership numbers and logins are not stored.</Small>
      <Action icon="plus" onPress={() => router.push('/life/money/loyalty/edit' as Href)}>
        Add programme
      </Action>
      {list.length ? (
        <ListGroup>
          {list.map((i) => (
            <Row
              key={i.id}
              icon="star"
              title={i.name || 'Untitled programme'}
              subtitle={subtitle(i)}
              onPress={() => router.push(`/life/money/loyalty/edit?id=${i.id}` as Href)}
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>No programmes yet</Text>
          <Small>Add an airline, hotel or shop programme with the points balance you last saw. Nothing is filled in for you.</Small>
        </View>
      )}
    </Screen>
  )
}

function subtitle(i: Item) {
  const points = i.quantity === null ? 'No balance entered' : `${i.quantity.toLocaleString('en-GB')} points`
  const parts = [i.status, i.fields.tier?.trim(), points]
  parts.push(isDateKey(i.date) ? `as of ${longDate(i.date)}` : 'no date entered')
  return parts.filter(Boolean).join(' · ')
}
