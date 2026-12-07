import { router, Stack, type Href } from 'expo-router'
import { View } from 'react-native'
import { dateLabel, isDateKey, longDate, type Treatment } from '@/model'
import { SpaceOff } from '@/space-off'
import { useStore } from '@/store'
import { Action, Empty, ErrorState, ListGroup, LoadingState, Row, Screen, SectionHead, Small } from '@/ui'

// B-09 Treatment history. Each entry is something you recorded as having happened. Bookings live in appointments.
export default function TreatmentHistory() {
  const { treatments, profile, status, reload } = useStore()
  if (!profile.spaces.routines) return <SpaceOff title="Treatment history" space="Beauty" />
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Treatment history' }} />
        <LoadingState />
      </Screen>
    )
  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Treatment history' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )

  const sorted = treatments
    .filter((t) => isDateKey(t.date))
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
  const months = groupByMonth(sorted)

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Treatment history' }} />
      <Action icon="plus" onPress={() => router.push('/style/beauty/treatments/edit' as Href)}>
        Log a treatment
      </Action>
      {months.length ? (
        months.map(([ym, items]) => (
          <View key={ym}>
            <SectionHead title={dateLabel(`${ym}-01`, { month: 'long', year: 'numeric' })} />
            <ListGroup>
              {items.map((t) => (
                <Row
                  key={t.id}
                  icon="sparkle"
                  tone="lilac"
                  title={t.name}
                  subtitle={[longDate(t.date), t.place].filter(Boolean).join(' · ')}
                  onPress={() => router.push({ pathname: '/style/beauty/treatments/edit', params: { id: t.id } } as unknown as Href)}
                />
              ))}
            </ListGroup>
          </View>
        ))
      ) : (
        <Empty
          icon="sparkle"
          title="No treatments logged"
          text="After a facial, lash set or salon visit, log it here with the date. Nothing is marked done until you log it."
        />
      )}
      <Small>Entries are what you recorded. Her Space doesn’t judge results or give treatment advice.</Small>
    </Screen>
  )
}

// Newest month first. Each month keeps the order it arrived in (already newest first).
function groupByMonth(list: Treatment[]): [string, Treatment[]][] {
  const groups = new Map<string, Treatment[]>()
  for (const t of list) {
    const ym = t.date.slice(0, 7)
    groups.set(ym, [...(groups.get(ym) ?? []), t])
  }
  return [...groups.entries()]
}
