import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Linking, Text, View } from 'react-native'
import { stripMeta } from '@/hooks'
import { blankPerson, peopleOf, type Person } from '@/model'
import { errorText, useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, MoveButtons, moveItem, PrivacyNote, Row, Screen, Small } from '@/ui'

// HOME-11 Household emergency contacts. Only people she types in, in the order she chose.
// No emergency service numbers are filled in, nobody is told they are listed, and nothing is called except when she taps Call.
export default function HomeContacts() {
  const p = usePalette()
  const { status, reload, people, save, notify } = useStore()
  const [busy, setBusy] = useState(false)

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Emergency contacts' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Emergency contacts' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const list = peopleOf(people, 'emergency').slice().sort(byOrder)

  async function move(from: number, to: number) {
    if (busy) return
    setBusy(true)
    try {
      const next = moveItem(list, from, to)
      for (const [i, person] of next.entries()) {
        if (person.fields.order === String(i)) continue
        const data = stripMeta(person)
        await save('person', { ...blankPerson('emergency'), ...data, fields: { ...data.fields, order: String(i) } }, person.id)
      }
    } catch (cause) {
      notify(errorText(cause, 'Couldn’t reorder. Try again.'), true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Emergency contacts' }} />
      <Small>Put the person to call first at the top. Calls start only when you tap Call.</Small>

      <Action icon="plus" onPress={() => router.push('/life/home/contacts/edit' as Href)}>
        Add contact
      </Action>

      {list.length ? (
        <View style={{ gap: space.m }}>
          {list.map((person, i) => (
            <View key={person.id} style={{ gap: space.s }}>
              <ListGroup>
                <Row
                  first
                  icon="user"
                  title={person.name || 'Unnamed contact'}
                  subtitle={person.relation || undefined}
                  onPress={() => router.push(`/life/home/contacts/edit?id=${person.id}` as Href)}
                  right={<MoveButtons label={person.name || 'contact'} index={i} count={list.length} onMove={(a, b) => void move(a, b)} />}
                />
              </ListGroup>
              <Action
                secondary
                icon="phone"
                onPress={() =>
                  void Linking.openURL(`tel:${dialable(person.fields.phone ?? '')}`).catch(() => notify('Couldn’t open the dialler.', true))
                }
              >
                {`Call ${person.name || 'contact'}: ${person.fields.phone ?? ''}`}
              </Action>
            </View>
          ))}
        </View>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>No contacts yet</Text>
          <Small>Add the people to ring if something goes wrong at home. Nothing is filled in for you, including emergency service numbers.</Small>
        </View>
      )}

      <PrivacyNote>Stored on this phone only. Nobody on this list is contacted or told they are on it.</PrivacyNote>
    </Screen>
  )
}

function orderOf(person: Person) {
  const n = Number(person.fields.order)
  return person.fields.order && Number.isFinite(n) ? n : Number.MAX_SAFE_INTEGER
}

function byOrder(a: Person, b: Person) {
  return orderOf(a) - orderOf(b) || a.createdAt.localeCompare(b.createdAt)
}

function dialable(phone: string) {
  return phone.replace(/[^\d+*#]/g, '')
}
