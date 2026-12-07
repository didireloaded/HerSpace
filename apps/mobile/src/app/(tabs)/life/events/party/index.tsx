import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { progressText, PARTY_KIND, tasksOf } from '@/features/party'
import { peopleOf } from '@/model'
import { useStore } from '@/store'
import { space } from '@/theme'
import { Action, Chip, Empty, ErrorState, ListGroup, LoadingState, PrivacyNote, Row, Screen } from '@/ui'

// EVENT-02 Bridal party organiser. Lists the people helping with an occasion and their tasks. Nothing is sent to them and they cannot see their tasks.
export default function PartyIndex() {
  const { status, reload, projects, people } = useStore()
  const [picked, setPicked] = useState('')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Party' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Party' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const occasions = projects.filter((x) => x.kind === 'occasion' && !x.archived)
  if (!occasions.length)
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Party' }} />
        <Empty icon="people" title="Add an occasion first" text="Your party is kept under an occasion, like a wedding or a birthday. Add one in Plans, then come back here. Nothing is filled in for you.">
          <Action secondary onPress={() => router.push('/plans' as Href)}>
            Go to plans
          </Action>
        </Empty>
      </Screen>
    )

  const occasion = occasions.find((o) => o.id === picked) ?? occasions[0]!
  const party = peopleOf(people, PARTY_KIND)
    .filter((x) => x.fields.refId === occasion.id)
    .sort((a, b) => a.name.localeCompare(b.name))

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Party' }} />
      {occasions.length > 1 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
          {occasions.map((o) => (
            <Chip key={o.id} label={o.title || 'Untitled occasion'} selected={o.id === occasion.id} onPress={() => setPicked(o.id)} />
          ))}
        </View>
      )}
      <Action icon="plus" onPress={() => router.push(`/life/events/party/edit?occasion=${occasion.id}` as Href)}>
        Add person
      </Action>
      {party.length ? (
        <ListGroup>
          {party.map((x) => (
            <Row
              key={x.id}
              icon="user"
              title={x.name}
              subtitle={[x.relation, progressText(tasksOf(x))].filter(Boolean).join(' · ')}
              onPress={() => router.push(`/life/events/party/${x.id}` as Href)}
            />
          ))}
        </ListGroup>
      ) : (
        <Empty icon="people" title="No one added yet" text={`Add the people helping with ${occasion.title || 'this occasion'} and what each is doing. Nothing is filled in for you.`} />
      )}
      <PrivacyNote>Nothing is sent to these people and they cannot see their tasks. This list is only for you.</PrivacyNote>
    </Screen>
  )
}
