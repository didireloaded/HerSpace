import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Linking, View } from 'react-native'
import { peopleOf, type Person } from '@/model'
import { useStore } from '@/store'
import { space } from '@/theme'
import { Action, Body, Chip, ErrorState, IconButton, ListGroup, LoadingState, Row, Screen, SearchField, Small } from '@/ui'

// HEALTH-14 Healthcare provider directory. A contact list she types herself. No conditions, ratings, lookups or booking; Call only opens the dialler. Exports nothing to other screens.
export default function HealthProviders() {
  const { status, reload, people } = useStore()
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState('')
  const [callError, setCallError] = useState('')

  const header = <Stack.Screen options={{ title: 'Healthcare contacts' }} />
  if (status.state === 'error')
    return (
      <Screen>
        {header}
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        {header}
        <LoadingState rows={3} />
      </Screen>
    )

  const all = peopleOf(people, 'health-provider')
  const types = [...new Set(all.map((x) => x.relation.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b))
  const activeType = types.includes(kind) ? kind : ''
  const q = query.trim().toLowerCase()
  const list = all
    .filter(
      (x) =>
        (!activeType || x.relation.trim() === activeType) &&
        (!q || x.name.toLowerCase().includes(q) || (x.fields.practice ?? '').toLowerCase().includes(q)),
    )
    .sort((a, b) => a.name.localeCompare(b.name))

  const call = (phone: string) => {
    setCallError('')
    Linking.openURL(`tel:${phone.replace(/\s+/g, '')}`).catch(() => setCallError('Couldn’t open the phone dialler.'))
  }

  return (
    <Screen>
      {header}
      {all.length ? <SearchField value={query} onChangeText={setQuery} placeholder="Search by name or practice" /> : null}
      {types.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
          <Chip label="All" selected={!activeType} onPress={() => setKind('')} />
          {types.map((t) => (
            <Chip key={t} label={t} selected={activeType === t} onPress={() => setKind(t)} />
          ))}
        </View>
      ) : null}

      <Action icon="plus" onPress={() => router.push('/life/health/providers/edit' as Href)}>
        Add contact
      </Action>
      {callError ? <Small>{callError}</Small> : null}

      {list.length ? (
        <ListGroup>
          {list.map((x) => (
            <Row
              key={x.id}
              icon="user"
              title={x.name || 'Unnamed contact'}
              subtitle={subtitle(x)}
              onPress={() => router.push(`/life/health/providers/edit?id=${x.id}` as Href)}
              right={
                x.fields.phone?.trim() ? (
                  <IconButton icon="phone" label={`Call ${x.name || 'contact'}`} onPress={() => call(x.fields.phone.trim())} />
                ) : undefined
              }
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Body>{all.length ? 'No match' : 'No contacts yet'}</Body>
          <Small>
            {all.length
              ? 'Nothing saved matches that search or type.'
              : 'Add your GP, dentist, pharmacy or anyone else you see. Nothing is filled in for you, and nothing leaves this phone.'}
          </Small>
        </View>
      )}
    </Screen>
  )
}

function subtitle(x: Person) {
  return [x.relation.trim() || 'No type set', x.fields.practice?.trim() ?? ''].filter(Boolean).join(' · ')
}
