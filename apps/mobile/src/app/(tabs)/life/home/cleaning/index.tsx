import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { StatusChip } from '@/kit'
import { stripMeta } from '@/hooks'
import { addDays, isDateKey, itemsIn, todayKey, type Item } from '@/model'
import { dueText, everyText, scheduleChore } from '@/features/cleaning'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, Row, Screen, SectionHead, Small } from '@/ui'

// HOME-01 Room-by-room cleaning schedules. Lists the chores she added, grouped by the room she typed. It does not suggest chores or intervals, and shows no scores.
export default function Cleaning() {
  const p = usePalette()
  const { status, reload, items, save, notify, profile } = useStore()
  const [dueOnly, setDueOnly] = useState(false)

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Cleaning' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Cleaning' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const today = todayKey()
  const all = itemsIn(items, 'chore')
  const isDue = (c: Item) => isDateKey(c.until) && c.until <= today
  const due = all.filter(isDue)
  const shown = (dueOnly ? due : all).slice().sort(byNext)

  const groups = new Map<string, { room: string; chores: Item[] }>()
  for (const c of shown) {
    const room = (c.fields.room ?? '').trim()
    const key = room.toLowerCase()
    const g = groups.get(key) ?? { room, chores: [] }
    g.chores.push(c)
    groups.set(key, g)
  }
  const ordered = [...groups.values()].sort((a, b) => (a.room && !b.room ? -1 : !a.room && b.room ? 1 : a.room.localeCompare(b.room)))

  async function done(chore: Item) {
    const days = chore.quantity ?? 0
    const until = days >= 1 ? addDays(today, days) : ''
    try {
      await save('item', { ...stripMeta(chore), date: today, until }, chore.id)
      const remind = chore.fields.remind === 'yes'
      const scheduled = await scheduleChore(chore.id, chore.name, remind ? until : '', profile.alerts)
      notify(remind && !scheduled ? 'Marked done, no reminder set' : 'Marked done')
    } catch {
      notify('Couldn’t save that. Try again.', true)
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Cleaning' }} />
      <Action icon="plus" onPress={() => router.push('/life/home/cleaning/edit' as Href)}>
        Add chore
      </Action>

      {all.length ? (
        <View style={{ flexDirection: 'row', gap: space.s }}>
          <StatusChip label="All" count={all.length} selected={!dueOnly} onPress={() => setDueOnly(false)} />
          <StatusChip label="Due" count={due.length} selected={dueOnly} onPress={() => setDueOnly(true)} />
        </View>
      ) : null}

      {all.length === 0 ? (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>No chores yet</Text>
          <Small>Add a chore, the room it belongs to and how many days between each clean. Nothing is filled in for you.</Small>
        </View>
      ) : shown.length === 0 ? (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>Nothing due</Text>
          <Small>None of your chores are due today. Choose All to see every chore.</Small>
        </View>
      ) : (
        ordered.map((g) => (
          <View key={g.room || '__none'} style={{ gap: space.s }}>
            <SectionHead title={g.room || 'No room'} />
            <ListGroup>
              {g.chores.map((chore, i) => (
                <Row
                  key={chore.id}
                  first={i === 0}
                  icon="tasks"
                  title={chore.name || 'Untitled chore'}
                  subtitle={[chore.quantity ? everyText(chore.quantity) : '', dueText(chore.until, today)].filter(Boolean).join(' · ')}
                  onPress={() => router.push(`/life/home/cleaning/edit?id=${chore.id}` as Href)}
                  right={
                    <Action secondary onPress={() => void done(chore)}>
                      Done
                    </Action>
                  }
                />
              ))}
            </ListGroup>
          </View>
        ))
      )}
    </Screen>
  )
}

function byNext(a: Item, b: Item) {
  const da = isDateKey(a.until) ? a.until : '9999-12-31'
  const db = isDateKey(b.until) ? b.until : '9999-12-31'
  return da.localeCompare(db) || a.name.localeCompare(b.name)
}
