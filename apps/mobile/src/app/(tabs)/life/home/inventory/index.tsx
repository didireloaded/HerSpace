import { formatMoney } from '@her-space/domain'
import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { StatusChip } from '@/kit'
import { isDateKey, itemsIn, longDate } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, Row, Screen, Small } from '@/ui'

// HOME-04 Furniture and appliance inventory list. Shows only what she typed, filtered by room. No values are estimated or looked up.
export default function Inventory() {
  const p = usePalette()
  const { status, reload, items } = useStore()
  const [room, setRoom] = useState('')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Inventory' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Inventory' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const all = itemsIn(items, 'home')
  const rooms = [...new Set(all.map((i) => (i.fields.room ?? '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b))
  const active = room && rooms.includes(room) ? room : ''
  const list = all
    .filter((i) => !active || (i.fields.room ?? '').trim() === active)
    .sort((a, b) => a.name.localeCompare(b.name))

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Inventory' }} />
      {rooms.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.s }}>
          <StatusChip label="All rooms" count={all.length} selected={!active} onPress={() => setRoom('')} />
          {rooms.map((r) => (
            <StatusChip
              key={r}
              label={r}
              count={all.filter((i) => (i.fields.room ?? '').trim() === r).length}
              selected={active === r}
              onPress={() => setRoom(r)}
            />
          ))}
        </ScrollView>
      ) : null}

      <Action icon="plus" onPress={() => router.push('/life/home/inventory/edit' as Href)}>
        Add item
      </Action>

      {list.length ? (
        <ListGroup>
          {list.map((i) => (
            <Row
              key={i.id}
              icon="home"
              title={i.name || 'Untitled item'}
              subtitle={subtitle(i)}
              onPress={() => router.push(`/life/home/inventory/edit?id=${i.id}` as Href)}
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{active ? `Nothing in ${active}` : 'No items yet'}</Text>
          <Small>
            {active
              ? 'Items you file under this room show here.'
              : 'Add furniture, appliances and electronics with the room they are in. Nothing is filled in for you, and any price is what you paid.'}
          </Small>
        </View>
      )}
    </Screen>
  )
}

function subtitle(i: ReturnType<typeof itemsIn>[number]) {
  const room = (i.fields.room ?? '').trim()
  const paid = i.amountMinor === null ? '' : `Paid ${formatMoney({ amountMinor: i.amountMinor, currency: i.currency })}`
  const bought = isDateKey(i.date) ? `bought ${longDate(i.date)}` : ''
  return [i.status || 'Other', room || 'No room', paid, bought].filter(Boolean).join(' · ')
}
