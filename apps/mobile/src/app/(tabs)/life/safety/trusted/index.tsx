import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Linking, Text, View } from 'react-native'
import { stripMeta } from '@/hooks'
import { blankPerson, peopleOf, type Person } from '@/model'
import { errorText, useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, MoveButtons, moveItem, PrivacyNote, Row, Screen, Small } from '@/ui'

// SAFE-01 Trusted contact directory. Only people she types in, in the order she chose.
// Nobody is told they are listed or contacted by the app. Call and Message open her own phone apps only when she taps them.
export default function TrustedContacts() {
  const p = usePalette()
  const { status, reload, people, save, notify } = useStore()
  const [busy, setBusy] = useState(false)

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Trusted people' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Trusted people' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const list = peopleOf(people, 'trusted').slice().sort(byOrder)

  async function move(from: number, to: number) {
    if (busy) return
    setBusy(true)
    try {
      const next = moveItem(list, from, to)
      for (const [i, person] of next.entries()) {
        if (person.fields.order === String(i)) continue
        const data = stripMeta(person)
        await save('person', { ...blankPerson('trusted'), ...data, fields: { ...data.fields, order: String(i) } }, person.id)
      }
    } catch (cause) {
      notify(errorText(cause, 'Couldn’t reorder. Try again.'), true)
    } finally {
      setBusy(false)
    }
  }

  function open(scheme: 'tel' | 'sms', person: Person) {
    const label = scheme === 'tel' ? 'the dialler' : 'messages'
    void Linking.openURL(`${scheme}:${dialable(person.fields.phone ?? '')}`).catch(() => notify(`Couldn’t open ${label}.`, true))
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Trusted people' }} />
      <Small>Put the person you would turn to first at the top.</Small>

      <Action icon="plus" onPress={() => router.push('/life/safety/trusted/edit' as Href)}>
        Add a person
      </Action>

      {list.length ? (
        <View style={{ gap: space.m }}>
          {list.map((person, i) => {
            const name = person.name || 'Unnamed person'
            return (
              <View key={person.id} style={{ gap: space.s }}>
                <ListGroup>
                  <Row
                    first
                    icon="user"
                    title={name}
                    subtitle={person.relation || undefined}
                    onPress={() => router.push(`/life/safety/trusted/edit?id=${person.id}` as Href)}
                    right={<MoveButtons label={name} index={i} count={list.length} onMove={(a, b) => void move(a, b)} />}
                  />
                </ListGroup>
                <Action secondary icon="phone" onPress={() => open('tel', person)}>
                  {`Call ${name}`}
                </Action>
                <Action secondary icon="inbox" onPress={() => open('sms', person)}>
                  {`Message ${name}`}
                </Action>
              </View>
            )
          })}
        </View>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>No one added yet</Text>
          <Small>Add the people you trust, with a phone number and anything you would want them to know. Nothing is filled in for you, including emergency service numbers.</Small>
        </View>
      )}

      <PrivacyNote>
        Stored on this phone only. People on this list are not told they are on it, are not contacted by the app, and receive nothing automatically. Check-ins, alerts and location sharing are not part of this app yet.
      </PrivacyNote>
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
