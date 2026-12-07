import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { StatusChip } from '@/kit'
import { isDateKey, itemsIn, longDate, todayKey, type Item } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, PrivacyNote, Row, Screen, Small } from '@/ui'
import type { IconName } from '@/icons'

// TRAVEL-05, TRAVEL-06, SOCIAL-14 Reservation organiser. Notes about bookings made elsewhere: nothing is booked, checked or changed from here.
type Filter = 'all' | 'hotel' | 'flight' | 'dinner'

const filters: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'hotel', label: 'Hotels' },
  { key: 'flight', label: 'Flights' },
  { key: 'dinner', label: 'Dinners' },
]

const typeLabel: Record<string, string> = { hotel: 'Hotel', flight: 'Flight', dinner: 'Dinner', other: 'Other' }

export default function Reservations() {
  const p = usePalette()
  const { status, reload, items } = useStore()
  const [filter, setFilter] = useState<Filter>('all')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Reservations' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Reservations' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const today = todayKey()
  const all = itemsIn(items, 'reservation')
  const count = (f: Filter) => (f === 'all' ? all.length : all.filter((r) => r.status === f).length)
  const shown = all.filter((r) => filter === 'all' || r.status === filter)
  const upcoming = shown.filter((r) => !isPast(r, today)).sort((a, b) => sortKey(a).localeCompare(sortKey(b)))
  const past = shown.filter((r) => isPast(r, today)).sort((a, b) => sortKey(b).localeCompare(sortKey(a)))

  const renderRows = (list: Item[]) => (
    <ListGroup>
      {list.map((r) => (
        <Row
          key={r.id}
          icon={iconFor(r.status)}
          title={r.name || 'Untitled reservation'}
          subtitle={subtitleOf(r)}
          onPress={() => router.push(`/life/reservations/edit?id=${r.id}` as Href)}
        />
      ))}
    </ListGroup>
  )

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Reservations' }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
        {filters.map((f) => (
          <StatusChip key={f.key} label={f.label} count={count(f.key)} selected={filter === f.key} onPress={() => setFilter(f.key)} />
        ))}
      </View>

      <Action icon="plus" onPress={() => router.push('/life/reservations/edit' as Href)}>
        Add reservation
      </Action>

      {shown.length === 0 ? (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{all.length ? 'Nothing in this list' : 'No reservations yet'}</Text>
          <Small>
            {all.length
              ? 'Pick another filter or add one.'
              : 'Add a hotel, flight or dinner you booked elsewhere. These are your own notes, nothing is filled in for you.'}
          </Small>
        </View>
      ) : (
        <>
          {upcoming.length ? (
            <View style={{ gap: space.s }}>
              <Text style={[type.small, { color: p.muted }]}>Upcoming</Text>
              {renderRows(upcoming)}
            </View>
          ) : null}
          {past.length ? (
            <View style={{ gap: space.s }}>
              <Text style={[type.small, { color: p.muted }]}>Past</Text>
              {renderRows(past)}
            </View>
          ) : null}
        </>
      )}

      <PrivacyNote>These are notes you typed. The app does not book, check or change anything. Keep passport numbers and card details out.</PrivacyNote>
    </Screen>
  )
}

function endOf(r: Item) {
  return isDateKey(r.until) ? r.until : r.date
}
function isPast(r: Item, today: string) {
  return isDateKey(endOf(r)) && endOf(r) < today
}
function sortKey(r: Item) {
  return `${isDateKey(r.date) ? r.date : '9999-12-31'} ${r.fields.time ?? ''} ${r.name}`
}
function iconFor(s: string): IconName {
  return s === 'hotel' ? 'moon' : s === 'flight' ? 'compass' : s === 'dinner' ? 'coffee' : 'calendar'
}
function subtitleOf(r: Item) {
  const when = isDateKey(r.date)
    ? isDateKey(r.until) && r.until !== r.date
      ? `${longDate(r.date)} to ${longDate(r.until)}`
      : longDate(r.date)
    : 'No date'
  const route = r.status === 'flight' && (r.fields.from || r.fields.to) ? [`${r.fields.from || '?'} to ${r.fields.to || '?'}`] : []
  return [typeLabel[r.status] ?? 'Reservation', when, r.fields.time, ...route].filter(Boolean).join(' · ')
}
