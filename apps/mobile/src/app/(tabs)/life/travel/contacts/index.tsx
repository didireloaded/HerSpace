import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { useState } from 'react'
import { Linking, Text, View } from 'react-native'
import { dialUrl, tripContactKind } from '@/features/travel-contacts'
import { longDate, peopleOf } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, Choices, ErrorState, IconButton, ListGroup, LoadingState, PrivacyNote, Row, Screen, Small } from '@/ui'

// TRAVEL-10 Destination contacts. Lists only what she types for a trip. No numbers are filled in, looked up or checked, and nobody is contacted by the app.
export default function TripContacts() {
  const p = usePalette()
  const { trip: tripParam } = useLocalSearchParams<{ trip?: string }>()
  const { status, reload, projects, people } = useStore()
  const [picked, setPicked] = useState('')
  const [callError, setCallError] = useState('')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Destination contacts' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Destination contacts' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const trips = projects.filter((t) => t.kind === 'trip' && !t.archived)

  if (!trips.length)
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Destination contacts' }} />
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>Add a trip first</Text>
          <Small>Contacts are kept per trip. Add a trip, then come back to note who to call there. Nothing is filled in for you.</Small>
        </View>
      </Screen>
    )

  const tripId = trips.some((t) => t.id === picked) ? picked : trips.some((t) => t.id === tripParam) ? (tripParam as string) : trips[0].id
  const trip = trips.find((t) => t.id === tripId) ?? trips[0]
  const contacts = peopleOf(people, tripContactKind)
    .filter((c) => c.fields.refId === trip.id)
    .sort((a, b) => a.name.localeCompare(b.name))
  const labels = Object.fromEntries(trips.map((t) => [t.id, t.title || 'Untitled trip']))

  const call = (phone: string) => {
    setCallError('')
    Linking.openURL(dialUrl(phone)).catch(() => setCallError('Couldn’t open the dialler on this device.'))
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Destination contacts' }} />
      {trips.length > 1 ? (
        <Choices label="Trip" options={trips.map((t) => t.id)} labels={labels} value={trip.id} onChange={setPicked} />
      ) : (
        <View style={{ gap: space.xs }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{labels[trip.id]}</Text>
          {trip.date ? <Small>{longDate(trip.date)}</Small> : null}
        </View>
      )}

      <Action icon="plus" onPress={() => router.push(`/life/travel/contacts/edit?trip=${trip.id}` as Href)}>
        Add contact
      </Action>
      {callError ? <Small>{callError}</Small> : null}

      {contacts.length ? (
        <ListGroup>
          {contacts.map((c) => (
            <Row
              key={c.id}
              icon="phone"
              title={c.name || 'Unnamed contact'}
              subtitle={[c.relation || 'Other', c.fields.phone].filter(Boolean).join(' · ')}
              onPress={() => router.push(`/life/travel/contacts/edit?trip=${trip.id}&id=${c.id}` as Href)}
              right={
                c.fields.phone ? <IconButton icon="phone" label={`Call ${c.name || 'contact'}`} onPress={() => call(c.fields.phone)} /> : undefined
              }
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>No contacts for this trip</Text>
          <Small>
            Add the people you may need to reach there, such as where you are staying or your insurer. The list is only what you type. No emergency or embassy numbers are filled in, so look them up from an official source and enter them yourself.
          </Small>
        </View>
      )}
      <PrivacyNote>Stays on this phone. Tapping call opens your dialler. The app never contacts anyone.</PrivacyNote>
    </Screen>
  )
}
