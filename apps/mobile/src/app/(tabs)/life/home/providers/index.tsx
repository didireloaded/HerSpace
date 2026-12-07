import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Linking, View } from 'react-native'
import { longDate, isDateKey, peopleOf, type Person } from '@/model'
import { useStore } from '@/store'
import { space } from '@/theme'
import { Action, Chip, ErrorState, IconButton, ListGroup, LoadingState, Row, Screen, SearchField, Small, Body } from '@/ui'

// HOME-12 Service provider directory. Only people she saved herself. No ratings, listings, recommendations or booking; Call only opens the phone dialler.
export default function Providers() {
  const { status, reload, people } = useStore()
  const [query, setQuery] = useState('')
  const [service, setService] = useState('')
  const [callError, setCallError] = useState('')

  const header = <Stack.Screen options={{ title: 'Service providers' }} />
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

  const all = peopleOf(people, 'provider')
  const services = [...new Set(all.map((x) => x.relation.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b))
  const activeService = services.includes(service) ? service : ''
  const q = query.trim().toLowerCase()
  const list = all
    .filter((x) => (!activeService || x.relation.trim() === activeService) && (!q || x.name.toLowerCase().includes(q)))
    .sort((a, b) => a.name.localeCompare(b.name))

  const call = (phone: string) => {
    setCallError('')
    Linking.openURL(`tel:${phone.replace(/\s+/g, '')}`).catch(() => setCallError('Couldn’t open the phone dialler.'))
  }

  return (
    <Screen>
      {header}
      {all.length ? <SearchField value={query} onChangeText={setQuery} placeholder="Search by name" /> : null}
      {services.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
          <Chip label="All" selected={!activeService} onPress={() => setService('')} />
          {services.map((s) => (
            <Chip key={s} label={s} selected={activeService === s} onPress={() => setService(s)} />
          ))}
        </View>
      ) : null}

      <Action icon="plus" onPress={() => router.push('/life/home/providers/edit' as Href)}>
        Add provider
      </Action>
      {callError ? <Small>{callError}</Small> : null}

      {list.length ? (
        <ListGroup>
          {list.map((x) => (
            <Row
              key={x.id}
              icon="user"
              title={x.name || 'Unnamed provider'}
              subtitle={subtitle(x)}
              onPress={() => router.push(`/life/home/providers/edit?id=${x.id}` as Href)}
              right={
                x.fields.phone?.trim() ? (
                  <IconButton icon="phone" label={`Call ${x.name || 'provider'}`} onPress={() => call(x.fields.phone.trim())} />
                ) : undefined
              }
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Body>{all.length ? 'No match' : 'No providers yet'}</Body>
          <Small>
            {all.length
              ? 'Nothing saved matches that name or service.'
              : 'Add the plumber, electrician, cleaner or anyone else you use. Nothing is filled in for you, and nothing leaves this phone.'}
          </Small>
        </View>
      )}
    </Screen>
  )
}

function subtitle(x: Person) {
  const last = isDateKey(x.fields.lastUsed ?? '') ? `last used ${longDate(x.fields.lastUsed)}` : ''
  return [x.relation.trim() || 'No service set', x.fields.phone?.trim() ?? '', last].filter(Boolean).join(' · ')
}
