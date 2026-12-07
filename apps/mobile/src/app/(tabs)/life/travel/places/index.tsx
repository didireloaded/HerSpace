import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { kindOf, matchesSearch, PLACE, type PlaceKind } from '@/features/places'
import { StatusChip } from '@/kit'
import { itemsIn, longDate, isDateKey } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, Row, Screen, SearchField, Small } from '@/ui'

// TRAVEL-03 and TRAVEL-15 wish list of places and local experiences. Everything is what she typed: no suggestions, advice or lookups.
export default function Places() {
  const p = usePalette()
  const { status, reload, items } = useStore()
  const [kind, setKind] = useState<PlaceKind>('destination')
  const [done, setDone] = useState(false)
  const [query, setQuery] = useState('')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Places to go' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Places to go' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const all = itemsIn(items, PLACE)
  const ofKind = all.filter((i) => kindOf(i) === kind)
  const wantCount = ofKind.filter((i) => !i.done).length
  const doneCount = ofKind.filter((i) => i.done).length
  const list = ofKind
    .filter((i) => i.done === done && matchesSearch(i, query))
    .sort((a, b) => a.name.localeCompare(b.name))
  const nameOf = (id: string) => all.find((i) => i.id === id)?.name

  function subtitle(i: (typeof all)[number]) {
    const parts: string[] = []
    if (i.fields.area) parts.push(i.fields.area)
    if (kind === 'experience' && i.refId) {
      const parent = nameOf(i.refId)
      if (parent) parts.push(`In ${parent}`)
    }
    if (i.done && isDateKey(i.date)) parts.push(longDate(i.date))
    return parts.join(' · ') || undefined
  }

  const noun = kind === 'destination' ? 'destination' : 'experience'

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Places to go' }} />
      <View style={{ flexDirection: 'row', gap: space.s }}>
        <StatusChip label="Destinations" selected={kind === 'destination'} onPress={() => setKind('destination')} />
        <StatusChip label="Experiences" selected={kind === 'experience'} onPress={() => setKind('experience')} />
      </View>
      <View style={{ flexDirection: 'row', gap: space.s }}>
        <StatusChip label="Want to" count={wantCount} selected={!done} onPress={() => setDone(false)} />
        <StatusChip label="Done" count={doneCount} selected={done} onPress={() => setDone(true)} />
      </View>
      <SearchField value={query} onChangeText={setQuery} placeholder="Search name or area" />

      <Action icon="plus" onPress={() => router.push(`/life/travel/places/edit?kind=${kind}` as Href)}>
        {kind === 'destination' ? 'Add destination' : 'Add experience'}
      </Action>

      {list.length ? (
        <ListGroup>
          {list.map((i) => (
            <Row
              key={i.id}
              icon={kind === 'destination' ? 'compass' : 'star'}
              title={i.name || `Untitled ${noun}`}
              subtitle={subtitle(i)}
              onPress={() => router.push(`/life/travel/places/edit?id=${i.id}` as Href)}
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>
            {query.trim() ? 'Nothing matches' : done ? `No ${noun}s marked done` : `No ${noun}s yet`}
          </Text>
          <Small>
            {query.trim()
              ? 'Try a different word from the name or area.'
              : done
                ? `Mark a ${noun} as done when you have been or done it.`
                : `Add the ${noun}s you want to get to. Nothing is filled in for you and nothing is suggested.`}
          </Small>
        </View>
      )}
    </Screen>
  )
}
