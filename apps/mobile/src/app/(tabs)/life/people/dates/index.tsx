import { formatMoney } from '@her-space/domain'
import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { dateStatusLabels, isTimeText, parseChecklist, statusOf, type DateStatus } from '@/features/datenight'
import { StatusChip } from '@/kit'
import { isDateKey, itemsIn, peopleOf, relativeDay, todayKey, type Item } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, PrivacyNote, Row, Screen, Small } from '@/ui'

// SOCIAL-05 Date night planner list. Every idea is written by her. Nothing is suggested, looked up, booked or sent.
export default function Dates() {
  const p = usePalette()
  const { status, reload, items, people } = useStore()
  const [tab, setTab] = useState<DateStatus>('idea')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Date nights' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Date nights' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const all = itemsIn(items, 'datenight')
  const by = (s: DateStatus) => all.filter((i) => statusOf(i) === s)
  const ideas = by('idea').sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const planned = by('planned').sort(
    (a, b) => (isDateKey(a.date) ? a.date : '9999-12-31').localeCompare(isDateKey(b.date) ? b.date : '9999-12-31') || a.name.localeCompare(b.name),
  )
  const done = by('done').sort((a, b) => (isDateKey(b.date) ? b.date : '').localeCompare(isDateKey(a.date) ? a.date : ''))
  const lists = { idea: ideas, planned, done }
  const list = lists[tab]
  const today = todayKey()
  const friends = peopleOf(people, 'friend')

  const subtitle = (i: Item) => {
    const parts: string[] = []
    if (tab !== 'idea' && isDateKey(i.date)) {
      const time = isTimeText(i.fields.time ?? '') ? ` at ${i.fields.time}` : ''
      parts.push(`${relativeDay(i.date, today)}${time}`)
    }
    if (i.fields.place) parts.push(i.fields.place)
    const who = friends.find((f) => f.id === i.personId)
    if (who) parts.push(`with ${who.name || 'Unnamed'}`)
    if (i.amountMinor !== null) parts.push(formatMoney({ amountMinor: i.amountMinor, currency: i.currency }))
    const items = parseChecklist(i.fields.checklist)
    if (tab !== 'done' && items.length) parts.push(`${items.filter((c) => c.done).length} of ${items.length} ready`)
    return parts.join(' · ')
  }

  const empty: Record<DateStatus, [string, string]> = {
    idea: ['No ideas yet', 'Write down a date night you would like to have. Nothing is suggested for you.'],
    planned: ['Nothing planned', 'Give an idea a date and it moves here.'],
    done: ['Nothing marked as done', 'Date nights you mark as done stay here, with any private note you add.'],
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Date nights' }} />
      <View style={{ flexDirection: 'row', gap: space.s, flexWrap: 'wrap' }}>
        <StatusChip label="Ideas" count={ideas.length} selected={tab === 'idea'} onPress={() => setTab('idea')} />
        <StatusChip label="Planned" count={planned.length} selected={tab === 'planned'} onPress={() => setTab('planned')} />
        <StatusChip label="Done" count={done.length} selected={tab === 'done'} onPress={() => setTab('done')} />
      </View>

      <Action icon="plus" onPress={() => router.push('/life/people/dates/edit' as Href)}>
        Add date night
      </Action>

      {list.length ? (
        <ListGroup>
          {list.map((i) => (
            <Row
              key={i.id}
              icon="heart"
              title={i.name || 'Untitled date night'}
              subtitle={subtitle(i)}
              onPress={() => router.push(`/life/people/dates/edit?id=${i.id}` as Href)}
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{empty[tab][0]}</Text>
          <Small>{empty[tab][1]}</Small>
        </View>
      )}
      <PrivacyNote>Kept on this phone. Nothing is booked, looked up or sent to anyone.</PrivacyNote>
    </Screen>
  )
}
