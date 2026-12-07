import { router, Stack, type Href } from 'expo-router'
import { Text, View } from 'react-native'
import { byDue, dueText, everyText, JOB } from '@/features/maintenance'
import { itemsIn, todayKey } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, Row, Screen, Small } from '@/ui'

// HOME-03 Home maintenance list. Jobs and intervals are the ones she typed. Nothing is suggested.
export default function Maintenance() {
  const p = usePalette()
  const { status, reload, items } = useStore()

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Home maintenance' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Home maintenance' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const today = todayKey()
  const jobs = itemsIn(items, JOB).slice().sort(byDue)

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Home maintenance' }} />
      <Action icon="plus" onPress={() => router.push('/life/home/maintenance/edit' as Href)}>
        Add a job
      </Action>
      {jobs.length ? (
        <ListGroup>
          {jobs.map((j) => (
            <Row
              key={j.id}
              icon="tasks"
              title={j.name || 'Untitled job'}
              subtitle={`${everyText(j.quantity)} · ${dueText(j.until, today)}`}
              onPress={() => router.push(`/life/home/maintenance/${j.id}` as Href)}
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>No jobs yet</Text>
          <Small>Add a job you do around the home and how often, in months. Nothing is filled in for you.</Small>
        </View>
      )}
    </Screen>
  )
}
