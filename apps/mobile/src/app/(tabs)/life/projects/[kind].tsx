import { Redirect, router, Stack, useLocalSearchParams } from 'expo-router'
import { Text, View } from 'react-native'
import { Icon } from '@/icons'
import { Bar, Card, DateBadge, SectionTitle } from '@/kit'
import { isProjectKind, planner, relativeDay, todayKey, type Project, type ProjectKind } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, Empty, Screen, Small } from '@/ui'

// L05 Trips and occasions: a date-led timeline. Upcoming first (soonest on top), then past ones.
export default function Projects() {
  const { kind } = useLocalSearchParams<{ kind: string }>()
  const { projects } = useStore()
  if (kind === 'goal') return <Redirect href="/life/goals" />
  if (!isProjectKind(kind))
    return (
      <Screen>
        <Empty icon="alert" title="This page doesn’t exist" text="Go back and choose goals, trips or occasions." />
      </Screen>
    )
  const meta = planner[kind]
  const today = todayKey()
  const mine = projects.filter((x) => x.kind === kind && !x.archived)
  const upcoming = mine.filter((x) => !x.date || x.date >= today).sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'))
  const past = mine.filter((x) => x.date && x.date < today).sort((a, b) => b.date.localeCompare(a.date))
  return (
    <Screen>
      <Stack.Screen options={{ title: meta.page }} />
      <Action icon="plus" onPress={() => router.push({ pathname: '/project', params: { kind } })}>
        {`New ${meta.single}`}
      </Action>
      {mine.length ? (
        <>
          {upcoming.length ? (
            <View>
              <SectionTitle title="Upcoming" />
              <View style={{ gap: space.s }}>
                {upcoming.map((x) => (
                  <PlanCard key={x.id} plan={x} kind={kind} today={today} />
                ))}
              </View>
            </View>
          ) : null}
          {past.length ? (
            <View>
              <SectionTitle title="Past" />
              <View style={{ gap: space.s }}>
                {past.map((x) => (
                  <PlanCard key={x.id} plan={x} kind={kind} today={today} />
                ))}
              </View>
            </View>
          ) : null}
        </>
      ) : (
        <Empty icon={meta.icon} title={`No ${meta.page.toLowerCase()} yet`} text={meta.empty} />
      )}
    </Screen>
  )
}

function PlanCard({ plan, kind, today }: { plan: Project; kind: ProjectKind; today: string }) {
  const p = usePalette()
  const total = plan.checklist.length
  const done = plan.checklist.filter((c) => c.done).length
  const isPast = !!plan.date && plan.date < today
  const when = plan.date ? relativeDay(plan.date, today) : 'No date yet'
  return (
    <Card
      label={[plan.title, when, plan.place, total ? `${done} of ${total} checked` : ''].filter(Boolean).join(', ')}
      onPress={() => router.push({ pathname: '/project', params: { kind, id: plan.id } })}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, padding: space.m }}
    >
      {plan.date ? (
        <DateBadge date={plan.date} past={isPast} />
      ) : (
        <View style={{ width: 52, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: p.sage }}>
          <Icon name={planner[kind].icon} size={20} color={p.accent} />
        </View>
      )}
      <View style={{ flex: 1, gap: 6 }}>
        <Text numberOfLines={2} style={[type.rowTitle, { color: isPast ? p.muted : p.ink }]}>
          {plan.title}
        </Text>
        <Small>{[when, plan.place].filter(Boolean).join('  •  ')}</Small>
        {total ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s }}>
            <View style={{ flex: 1 }}>
              <Bar value={done / total} />
            </View>
            <Text style={{ fontSize: 13, color: p.muted, fontVariant: ['tabular-nums'] }}>{`${done}/${total}`}</Text>
          </View>
        ) : null}
      </View>
      <Icon name="right" size={18} color={p.muted} />
    </Card>
  )
}
