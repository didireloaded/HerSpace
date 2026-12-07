import { deadlineItems, type DeadlineKind, type DeadlineLine } from '@her-space/domain/src/budget.ts'
import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { Text, View } from 'react-native'
import { Icon } from '@/icons'
import { dateLabel, todayKey } from '@/model'
import { useStore } from '@/store'
import { space, usePalette } from '@/theme'
import { Action, Empty, ErrorState, ListGroup, LoadingState, Row, Screen, SectionHead } from '@/ui'

// Return deadlines (SHOP-08) and warranty ends (SHOP-11). One screen serves both, chosen by ?kind.
export default function Deadlines() {
  const p = usePalette()
  const { kind: kindParam } = useLocalSearchParams<{ kind?: string }>()
  const { status, reload, purchases } = useStore()
  const kind: DeadlineKind = kindParam === 'warranty' ? 'warranty' : 'return'
  const title = kind === 'warranty' ? 'Warranties' : 'Return deadlines'

  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title }} />
        <LoadingState />
      </Screen>
    )
  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title }} />
        <ErrorState message="Your purchases couldn’t be loaded." onRetry={reload} />
      </Screen>
    )

  const today = todayKey()
  const lines: DeadlineLine[] = purchases.map((x) => ({ id: x.id, name: x.item, returnBy: x.returnBy, warrantyUntil: x.warrantyUntil }))
  const items = deadlineItems(lines, today, kind)
  const groups: { label: string; state: 'due_soon' | 'open' | 'passed' }[] = [
    { label: 'Due soon', state: 'due_soon' },
    { label: 'Coming up', state: 'open' },
    { label: 'Passed', state: 'passed' },
  ]
  const noun = kind === 'warranty' ? 'warranty dates' : 'return dates'

  return (
    <Screen>
      <Stack.Screen options={{ title }} />
      {items.length ? (
        groups.map((group) => {
          const rows = items.filter((x) => x.state === group.state)
          if (!rows.length) return null
          return (
            <View key={group.state} style={{ gap: space.s }}>
              <SectionHead title={group.label} />
              <ListGroup>
                {rows.map((x) => (
                  <Row
                    key={x.id}
                    icon={kind === 'warranty' ? 'shield' : 'clock'}
                    title={x.name}
                    subtitle={`${dateLabel(x.date, { day: 'numeric', month: 'short' })}, ${daysText(x.daysLeft)}`}
                    onPress={() => router.push({ pathname: '/life/money/purchase', params: { id: x.id } } as unknown as Href)}
                    right={
                      group.state === 'passed' ? (
                        <Text style={{ color: p.muted, fontSize: 13, marginRight: space.s }}>Passed</Text>
                      ) : (
                        <Icon name="right" size={17} color={p.muted} />
                      )
                    }
                  />
                ))}
              </ListGroup>
            </View>
          )
        })
      ) : (
        <Empty
          icon={kind === 'warranty' ? 'shield' : 'clock'}
          title={`No ${noun} yet`}
          text={`Add a ${kind === 'warranty' ? 'warranty end' : 'return-by'} date to a purchase and it shows here with the days left.`}
        >
          <Action icon="plus" onPress={() => router.push('/life/money/purchase' as Href)}>
            Add purchase
          </Action>
        </Empty>
      )}
    </Screen>
  )
}

function daysText(days: number) {
  if (days === 0) return 'today'
  if (days === 1) return 'tomorrow'
  if (days > 0) return `${days} days left`
  if (days === -1) return 'yesterday'
  return `${-days} days ago`
}
