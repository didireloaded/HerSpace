import { formatMoney } from '@her-space/domain'
import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { registryCollection, registryCounts, isThanked } from '@/features/registry'
import { StatusChip } from '@/kit'
import { itemsIn, longDate, isDateKey, type Item } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, Chip, ErrorState, ListGroup, LoadingState, PrivacyNote, Row, Screen, Small } from '@/ui'

// EVENT-11 Gift registry. A private list on this phone: nothing is published, shared, sent or bought for her.
export default function Registry() {
  const p = usePalette()
  const { status, reload, projects, items } = useStore()
  const [picked, setPicked] = useState('')
  const [received, setReceived] = useState(false)

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Gift registry' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Gift registry' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const occasions = projects.filter((x) => x.kind === 'occasion' && !x.archived)
  const occasion = occasions.find((o) => o.id === picked) ?? occasions[0]

  if (!occasion)
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Gift registry' }} />
        <PrivacyNote>This list is private on this phone. Guests cannot see it, and nothing is published or sent.</PrivacyNote>
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>Add an occasion first</Text>
          <Small>A registry belongs to an occasion, such as a wedding or a birthday. Add one, then come back to list the gifts you would like. Nothing is filled in for you.</Small>
        </View>
      </Screen>
    )

  const all = itemsIn(items, registryCollection).filter((i) => i.refId === occasion.id)
  const wanted = all.filter((i) => !i.done)
  const got = all.filter((i) => i.done)
  const counts = registryCounts(all)
  const list = (received ? got : wanted).slice().sort((a, b) => a.name.localeCompare(b.name))

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Gift registry' }} />
      <PrivacyNote>This list is private on this phone. Guests cannot see it, and nothing is published or sent.</PrivacyNote>

      {occasions.length > 1 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
          {occasions.map((o) => (
            <Chip key={o.id} label={o.title || 'Untitled occasion'} selected={o.id === occasion.id} onPress={() => setPicked(o.id)} />
          ))}
        </View>
      ) : (
        <Text style={[type.rowTitle, { color: p.ink }]}>{occasion.title || 'Untitled occasion'}</Text>
      )}

      <View style={{ flexDirection: 'row', gap: space.s }}>
        <StatusChip label="Wanted" count={wanted.length} selected={!received} onPress={() => setReceived(false)} />
        <StatusChip label="Received" count={got.length} selected={received} onPress={() => setReceived(true)} />
      </View>

      {got.length ? (
        <Small>
          {counts.received} received, {counts.toThank} {counts.toThank === 1 ? 'thank-you' : 'thank-yous'} still to send.
        </Small>
      ) : null}

      <Action icon="plus" onPress={() => router.push(`/life/events/registry/edit?occasion=${occasion.id}` as Href)}>
        Add a gift
      </Action>

      {list.length ? (
        <ListGroup>
          {list.map((i) => (
            <Row
              key={i.id}
              icon="bag"
              title={i.name || 'Untitled gift'}
              subtitle={subtitle(i)}
              onPress={() => router.push(`/life/events/registry/edit?occasion=${occasion.id}&id=${i.id}` as Href)}
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{received ? 'Nothing received yet' : 'No gifts listed yet'}</Text>
          <Small>
            {received
              ? 'Mark a gift as received on its page and it moves here.'
              : 'Add the gifts you would like for this occasion. Nothing is suggested for you.'}
          </Small>
        </View>
      )}
    </Screen>
  )
}

function subtitle(i: Item) {
  const parts: string[] = []
  if (i.quantity && i.quantity > 1) parts.push(`Wanted: ${i.quantity}`)
  if (i.amountMinor !== null) parts.push(formatMoney({ amountMinor: i.amountMinor, currency: i.currency }))
  if (i.done) {
    parts.push(i.fields.from ? `From ${i.fields.from}` : 'Giver not noted')
    parts.push(isThanked(i) ? 'Thanked' : 'Thank-you to send')
    if (isDateKey(i.date)) parts.push(longDate(i.date))
  }
  return parts.join(' · ') || undefined
}
