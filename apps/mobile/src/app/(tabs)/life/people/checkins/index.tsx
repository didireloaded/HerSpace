import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { stripMeta } from '@/hooks'
import { addDays, isDateKey, itemsIn, peopleOf, relativeDay, todayKey } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, Empty, ErrorState, ListGroup, LoadingState, Row, Screen, Small } from '@/ui'
import { paceLabel, scheduleCheckin } from '@/features/checkins'

// SOCIAL-04 Friendship check-in reminders. A private list of the pace she picked per friend.
// It does not count, score or message anyone, and nothing is sent to the friend.
export default function Checkins() {
  const p = usePalette()
  const { status, reload, items, people, save, notify, profile } = useStore()
  const [busy, setBusy] = useState('')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Check-ins' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Check-ins' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const friends = peopleOf(people, 'friend')
  const checkins = itemsIn(items, 'checkin')
    .filter((c) => friends.some((f) => f.id === c.personId))
    .sort((a, b) => (a.until || '9999').localeCompare(b.until || '9999'))

  async function done(id: string) {
    const c = checkins.find((x) => x.id === id)
    const friend = friends.find((f) => f.id === c?.personId)
    if (!c || !friend || busy) return
    const days = c.quantity ?? 14
    const today = todayKey()
    const until = addDays(today, days)
    setBusy(id)
    try {
      await save('item', { ...stripMeta(c), date: today, until }, c.id)
      const scheduled = await scheduleCheckin(c.id, until, c.done, friend.name, profile.alerts)
      notify(c.done ? (scheduled ? 'Done. Next reminder set' : 'Done. No reminder could be set') : 'Done')
    } catch {
      notify('Could not save that. Try again.')
    } finally {
      setBusy('')
    }
  }

  if (!friends.length)
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Check-ins' }} />
        <Empty
          icon="people"
          title="No friends saved yet"
          text="Check-ins are for friends you save in People. Nothing is filled in for you."
        >
          <Action secondary onPress={() => router.push('/life/people' as Href)}>
            Go to People
          </Action>
        </Empty>
      </Screen>
    )

  const today = todayKey()
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Check-ins' }} />
      <Small>You set how often. Reminders stay on this phone and nothing is sent to your friends.</Small>
      <Action icon="plus" onPress={() => router.push('/life/people/checkins/edit' as Href)}>
        Add a check-in
      </Action>
      {checkins.length ? (
        <ListGroup>
          {checkins.map((c, i) => {
            const friend = friends.find((f) => f.id === c.personId)
            const when = isDateKey(c.until) ? relativeDay(c.until, today) : 'No date'
            return (
              <Row
                key={c.id}
                first={i === 0}
                icon="people"
                title={friend?.name || 'Friend'}
                subtitle={`${paceLabel(c.quantity)}, next ${when}`}
                onPress={() => router.push(`/life/people/checkins/edit?id=${c.id}` as Href)}
                right={
                  <Action secondary pending={busy === c.id} onPress={() => void done(c.id)}>
                    Done
                  </Action>
                }
              />
            )
          })}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>No check-ins yet</Text>
          <Small>Pick a friend and how often you would like a nudge. Nothing is added for you.</Small>
        </View>
      )}
    </Screen>
  )
}
