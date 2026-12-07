import { router, Stack, type Href } from 'expo-router'
import { useMemo, useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { peopleOf } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, Chip, ErrorState, ListGroup, LoadingState, PrivacyNote, Row, Screen, SearchField, Small } from '@/ui'

// CAREER-07 Professional contacts: people she typed in herself. Nothing is imported, looked up, scored or sent, and there are no nudges.
export default function Contacts() {
  const p = usePalette()
  const { status, reload, people } = useStore()
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('')

  const contacts = useMemo(() => peopleOf(people, 'professional'), [people])
  const tags = useMemo(() => [...new Set(contacts.flatMap((c) => c.tags))].sort((a, b) => a.localeCompare(b)), [contacts])

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Professional contacts' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Professional contacts' }} />
        <LoadingState rows={4} />
      </Screen>
    )

  const q = query.trim().toLowerCase()
  const activeTag = tags.includes(tag) ? tag : ''
  const list = contacts
    .filter((c) => !activeTag || c.tags.includes(activeTag))
    .filter((c) => !q || c.name.toLowerCase().includes(q) || (c.fields.company ?? '').toLowerCase().includes(q))
    .sort((a, b) => a.name.localeCompare(b.name))

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Professional contacts' }} />
      {contacts.length > 0 ? <SearchField value={query} onChangeText={setQuery} placeholder="Search name or company" /> : null}
      {tags.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.s }} style={{ flexGrow: 0 }}>
          <Chip label="All" selected={!activeTag} onPress={() => setTag('')} />
          {tags.map((t) => (
            <Chip key={t} label={t} selected={activeTag === t} onPress={() => setTag(activeTag === t ? '' : t)} />
          ))}
        </ScrollView>
      ) : null}

      <Action icon="plus" onPress={() => router.push('/life/work/contacts/edit' as Href)}>
        Add contact
      </Action>

      {list.length ? (
        <ListGroup>
          {list.map((c, i) => (
            <Row
              key={c.id}
              first={i === 0}
              icon="user"
              title={c.name || 'Unnamed contact'}
              subtitle={[c.relation, c.fields.company].filter(Boolean).join(' at ') || undefined}
              onPress={() => router.push(`/life/work/contacts/${c.id}` as Href)}
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{contacts.length ? 'No matches' : 'No contacts yet'}</Text>
          <Small>
            {contacts.length
              ? 'Try a different name, company or tag.'
              : 'Add people you work with or have met. Nothing is filled in for you and nothing is imported from your phone.'}
          </Small>
        </View>
      )}
      <PrivacyNote>Kept on this phone only. Nothing is sent or shared.</PrivacyNote>
    </Screen>
  )
}
