import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { peopleOf } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, PrivacyNote, Row, Screen, SearchField, Small } from '@/ui'

// SOCIAL-02 People you keep notes about, added by hand. Notes stay on this phone. No contacts import, no scores, no nudges.
export default function People() {
  const p = usePalette()
  const { status, reload, people } = useStore()
  const [query, setQuery] = useState('')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'People' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'People' }} />
        <LoadingState rows={4} />
      </Screen>
    )

  const all = peopleOf(people, 'friend').slice().sort((a, b) => a.name.localeCompare(b.name))
  const q = query.trim().toLowerCase()
  const list = q ? all.filter((x) => `${x.name} ${x.relation}`.toLowerCase().includes(q)) : all

  return (
    <Screen>
      <Stack.Screen options={{ title: 'People' }} />
      <PrivacyNote>Notes about people stay on this phone. Nothing is imported from your contacts.</PrivacyNote>
      {all.length ? <SearchField value={query} onChangeText={setQuery} placeholder="Search by name or relation" /> : null}
      <Action icon="plus" onPress={() => router.push('/life/people/edit' as Href)}>
        Add a person
      </Action>
      <ListGroup>
        <Row
          first
          icon="calendar"
          title="Birthdays"
          subtitle="Everyone with a birthday, soonest first"
          onPress={() => router.push('/life/people/birthdays' as Href)}
        />
        <Row
          icon="tag"
          title="Gift ideas"
          subtitle="Ideas for each person, and what you’ve given"
          onPress={() => router.push('/life/people/gifts' as Href)}
        />
        <Row
          icon="repeat"
          title="Check-ins"
          subtitle="How often you want to catch up"
          onPress={() => router.push('/life/people/checkins' as Href)}
        />
        <Row
          icon="heart"
          title="Date nights"
          subtitle="Ideas and plans you wrote down"
          onPress={() => router.push('/life/people/dates' as Href)}
        />
        <Row
          icon="star"
          title="Milestones"
          subtitle="Moments worth remembering"
          onPress={() => router.push('/life/people/milestones' as Href)}
        />
      </ListGroup>

      {list.length ? (
        <ListGroup>
          {list.map((x, i) => (
            <Row
              key={x.id}
              first={i === 0}
              icon="user"
              title={x.name || 'Unnamed'}
              subtitle={x.relation || undefined}
              onPress={() => router.push(`/life/people/${x.id}` as Href)}
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{all.length ? 'No one matches' : 'No people yet'}</Text>
          <Small>
            {all.length
              ? 'Try a different name or relation.'
              : 'Add someone to remember their birthday, what they like and anything else worth keeping. Nothing is filled in for you.'}
          </Small>
        </View>
      )}
    </Screen>
  )
}
