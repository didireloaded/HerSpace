import { formatMoney } from '@her-space/domain'
import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { StatusChip } from '@/kit'
import { isDateKey, itemsIn, longDate, peopleOf, type Item } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, Row, Screen, Small } from '@/ui'

// SHOP-13 gift ideas and SOCIAL-03 gift preferences. Ideas are typed in by her. Nothing is suggested, priced or linked for her.
export default function Gifts() {
  const p = usePalette()
  const { status, reload, items, people } = useStore()
  const [given, setGiven] = useState(false)

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Gift ideas' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Gift ideas' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const friends = peopleOf(people, 'friend')
  const all = itemsIn(items, 'gift')
  const ideas = all.filter((g) => !g.done)
  const doneList = all.filter((g) => g.done)
  const shown = given ? doneList : ideas
  const known = new Set(friends.map((f) => f.id))
  const groups = friends
    .map((f) => ({ key: f.id, title: f.name || 'Unnamed', list: shown.filter((g) => g.personId === f.id) }))
    .sort((a, b) => a.title.localeCompare(b.title))
    .filter((g) => g.list.length)
  const anyone = shown.filter((g) => !known.has(g.personId))
  if (anyone.length) groups.push({ key: 'anyone', title: 'Anyone', list: anyone })

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Gift ideas' }} />
      <View style={{ flexDirection: 'row', gap: space.s }}>
        <StatusChip label="Ideas" count={ideas.length} selected={!given} onPress={() => setGiven(false)} />
        <StatusChip label="Given" count={doneList.length} selected={given} onPress={() => setGiven(true)} />
      </View>

      {friends.length === 0 ? (
        <Text style={[type.small, { color: p.muted }]}>
          You can add ideas now and leave the person empty. Add people under People to file ideas by person.
        </Text>
      ) : null}

      <Action icon="plus" onPress={() => router.push('/life/people/gifts/edit' as Href)}>
        Add gift idea
      </Action>

      {groups.length ? (
        groups.map((g) => (
          <View key={g.key} style={{ gap: space.s }}>
            <Text accessibilityRole="header" style={[type.section, { color: p.ink }]}>
              {g.title}
            </Text>
            <ListGroup>
              {g.list
                .slice()
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((i) => (
                  <Row
                    key={i.id}
                    icon="package"
                    title={i.name || 'Untitled idea'}
                    subtitle={subtitle(i)}
                    onPress={() => router.push(`/life/people/gifts/edit?id=${i.id}` as Href)}
                  />
                ))}
            </ListGroup>
          </View>
        ))
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{given ? 'Nothing given yet' : 'No gift ideas yet'}</Text>
          <Small>
            {given
              ? 'Ideas you mark as given move here. Nothing is filled in for you.'
              : 'Add what you could give and who it is for. Nothing is suggested or filled in for you.'}
          </Small>
        </View>
      )}
    </Screen>
  )
}

function subtitle(i: Item) {
  const parts: string[] = []
  if (i.fields.occasion) parts.push(i.fields.occasion)
  if (i.amountMinor !== null) parts.push(formatMoney({ amountMinor: i.amountMinor, currency: i.currency }))
  if (i.done && isDateKey(i.date)) parts.push(`Given ${longDate(i.date)}`)
  if (i.link) parts.push('Link saved')
  return parts.join(' · ') || undefined
}
