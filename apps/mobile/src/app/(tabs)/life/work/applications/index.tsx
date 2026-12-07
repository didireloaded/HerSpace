import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { StatusChip } from '@/kit'
import { itemsIn, longDate, type Item } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, Row, Screen, Small } from '@/ui'

// CAREER-03 Job application tracker. Records what she types about each application. Nothing is submitted, scraped, scored or ranked.
const statuses = ['saved', 'applied', 'interview', 'offered', 'closed'] as const
type AppStatus = (typeof statuses)[number]
const labels: Record<AppStatus, string> = { saved: 'Saved', applied: 'Applied', interview: 'Interview', offered: 'Offered', closed: 'Closed' }

function latestOn(item: Item) {
  try {
    const list = JSON.parse(item.fields.history ?? '[]') as { status?: string; on?: string }[]
    const last = Array.isArray(list) ? list[list.length - 1] : undefined
    if (last?.on && /^\d{4}-\d{2}-\d{2}$/.test(last.on)) return last.on
  } catch {
    // fall through to the record's own dates
  }
  return item.date || item.createdAt.slice(0, 10)
}

export default function Applications() {
  const p = usePalette()
  const { status, reload, items } = useStore()
  const [filter, setFilter] = useState<AppStatus>('saved')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Applications' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Applications' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const all = itemsIn(items, 'application')
  const count = (s: AppStatus) => all.filter((i) => i.status === s).length
  const list = all
    .filter((i) => i.status === filter)
    .map((i) => ({ item: i, on: latestOn(i) }))
    .sort((a, b) => b.on.localeCompare(a.on) || a.item.name.localeCompare(b.item.name))

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Applications' }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
        {statuses.map((s) => (
          <StatusChip key={s} label={labels[s]} count={count(s)} selected={filter === s} onPress={() => setFilter(s)} />
        ))}
      </View>

      <Action icon="plus" onPress={() => router.push('/life/work/applications/edit' as Href)}>
        Add application
      </Action>

      {list.length ? (
        <ListGroup>
          {list.map(({ item, on }) => (
            <Row
              key={item.id}
              icon="tasks"
              title={item.name || 'Untitled role'}
              subtitle={[item.fields.company || 'No company entered', `${labels[filter]} ${longDate(on)}`].join(' · ')}
              onPress={() => router.push(`/life/work/applications/${item.id}` as Href)}
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{all.length ? `Nothing marked ${labels[filter].toLowerCase()}` : 'No applications yet'}</Text>
          <Small>
            {all.length
              ? 'Change an application’s status to see it here.'
              : 'Add a role you have saved or applied for. You type everything in yourself: nothing is submitted, collected from job sites or tracked for you, and nothing is filled in.'}
          </Small>
        </View>
      )}
    </Screen>
  )
}
