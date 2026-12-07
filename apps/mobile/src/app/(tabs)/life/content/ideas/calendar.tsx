import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { dateKey, isDateKey, itemsIn, longDate, todayKey } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { ErrorState, IconButton, ListGroup, LoadingState, Row, Screen, SectionHead, Small } from '@/ui'
import { collection, statusLabels, statusOf } from '@/features/content'

// CONTENT-02 Planning calendar. A date here means planned only. It lists items by their planned date and posts nothing.
export default function ContentCalendar() {
  const p = usePalette()
  const { status, reload, items } = useStore()
  const [month, setMonth] = useState(() => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Content calendar' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Content calendar' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const y = month.getFullYear()
  const m = month.getMonth()
  const from = dateKey(new Date(y, m, 1))
  const to = dateKey(new Date(y, m + 1, 0))
  const planned = itemsIn(items, collection)
    .filter((i) => isDateKey(i.date) && i.date >= from && i.date <= to && statusOf(i) !== 'archived')
    .sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name))
  const days = [...new Set(planned.map((i) => i.date))]
  const today = todayKey()

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Content calendar' }} />
      <Small>A date here means planned. Nothing is posted or scheduled from this app. Only the Published status says you posted it.</Small>
      <SectionHead title={new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' }).format(month)}>
        <View style={{ flexDirection: 'row' }}>
          <IconButton icon="left" label="Previous month" onPress={() => setMonth(new Date(y, m - 1, 1))} />
          <IconButton icon="right" label="Next month" onPress={() => setMonth(new Date(y, m + 1, 1))} />
        </View>
      </SectionHead>

      {days.length ? (
        days.map((day) => (
          <View key={day} style={{ gap: space.s }}>
            <Text style={[type.small, { color: day === today ? p.accent : p.muted, fontWeight: '600' }]}>{`${longDate(day)}${day === today ? ' (today)' : ''}`}</Text>
            <ListGroup>
              {planned
                .filter((i) => i.date === day)
                .map((i, n) => (
                  <Row
                    key={i.id}
                    first={n === 0}
                    title={i.name || 'Untitled idea'}
                    subtitle={[i.fields.platform || 'No platform', statusLabels[statusOf(i)]].join(' · ')}
                    onPress={() => router.push(`/life/content/ideas/edit?id=${i.id}` as Href)}
                  />
                ))}
            </ListGroup>
          </View>
        ))
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>Nothing planned this month</Text>
          <Small>Add a planned date to an idea and it shows up here. Archived ideas are left out.</Small>
        </View>
      )}
    </Screen>
  )
}
