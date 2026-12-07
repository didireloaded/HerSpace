import { Stack, useLocalSearchParams, router, type Href } from 'expo-router'
import { Text, View } from 'react-native'
import { itemsIn, plural } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Empty, ErrorState, ListGroup, LoadingState, Row, Screen, Small } from '@/ui'

// EVENT-12 seating by table label. Groups the guests you labelled and counts seats from party sizes. No seating is suggested or arranged for you.
export default function Tables() {
  const p = usePalette()
  const { occasion } = useLocalSearchParams<{ occasion?: string }>()
  const { status, reload, projects, items } = useStore()

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Seating' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Seating' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const occ = projects.find((x) => x.id === occasion && x.kind === 'occasion')
  const guests = itemsIn(items, 'guest').filter((g) => g.refId === occasion)
  if (!occ || !guests.length)
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Seating' }} />
        <Empty
          icon="people"
          title={occ ? 'No guests yet' : 'Choose an occasion'}
          text={occ ? 'Add guests to this occasion and give each a table label. Nothing is filled in for you.' : 'Open seating from an occasion’s guest list.'}
        />
      </Screen>
    )

  const groups = new Map<string, typeof guests>()
  for (const g of guests) {
    const key = (g.fields.table ?? '').trim()
    groups.set(key, [...(groups.get(key) ?? []), g])
  }
  const named = [...groups].filter(([k]) => k).sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
  const unseated = groups.get('') ?? []
  const seats = (l: typeof guests) => l.reduce((n, g) => n + (g.quantity ?? 1), 0)
  const section = (title: string, list: typeof guests) => (
    <View key={title || 'unseated'} style={{ gap: space.s }}>
      <Text style={[type.rowTitle, { color: p.ink }]}>{title || 'Unseated'}</Text>
      <Small>
        {plural(seats(list), 'seat')} · {plural(list.length, 'guest')}
      </Small>
      <ListGroup>
        {list
          .slice()
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((g) => (
            <Row
              key={g.id}
              icon="user"
              title={g.name || 'Unnamed guest'}
              subtitle={`party of ${g.quantity ?? 1}`}
              onPress={() => router.push(`/life/events/guests/edit?occasion=${occasion}&id=${g.id}` as Href)}
            />
          ))}
      </ListGroup>
    </View>
  )

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Seating' }} />
      <Small>Seats are the party sizes you entered, whatever each guest replied. Change a table label on the guest to move them.</Small>
      {named.map(([k, l]) => section(k, l))}
      {unseated.length ? section('', unseated) : null}
    </Screen>
  )
}
