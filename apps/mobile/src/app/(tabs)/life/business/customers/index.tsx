import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { peopleOf } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, Chip, ErrorState, ListGroup, LoadingState, Row, Screen, SearchField, Small } from '@/ui'

type Filter = 'all' | 'customer' | 'client'

// BIZ-04 and BIZ-15 customer and client list. Search and filter run on this phone. Nothing is imported from contacts, sent or exported.
export default function Customers() {
  const p = usePalette()
  const { status, reload, people } = useStore()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Customers and clients' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Customers and clients' }} />
        <LoadingState rows={4} />
      </Screen>
    )

  const all = peopleOf(people, 'customer')
  const q = query.trim().toLowerCase()
  const list = all
    .filter((c) => filter === 'all' || (c.fields.type || 'customer') === filter)
    .filter((c) => !q || c.name.toLowerCase().includes(q) || (c.fields.business ?? '').toLowerCase().includes(q))
    .sort((a, b) => a.name.localeCompare(b.name))

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Customers and clients' }} />
      <SearchField value={query} onChangeText={setQuery} placeholder="Search name or business" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
        <Chip label="All" selected={filter === 'all'} onPress={() => setFilter('all')} />
        <Chip label="Customers" selected={filter === 'customer'} onPress={() => setFilter('customer')} />
        <Chip label="Clients" selected={filter === 'client'} onPress={() => setFilter('client')} />
      </View>

      <Action icon="plus" onPress={() => router.push('/life/business/customers/edit' as Href)}>
        Add a person
      </Action>

      {list.length ? (
        <ListGroup>
          {list.map((c) => (
            <Row
              key={c.id}
              icon="user"
              title={c.name || 'No name'}
              subtitle={c.fields.business || undefined}
              onPress={() => router.push(`/life/business/customers/${c.id}` as Href)}
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{all.length ? 'No one matches' : 'No customers or clients yet'}</Text>
          <Small>
            {all.length
              ? 'Try another name or switch the filter.'
              : 'Add the people you sell to or work for. Nothing is filled in for you and nothing is imported from your contacts.'}
          </Small>
        </View>
      )}
    </Screen>
  )
}
