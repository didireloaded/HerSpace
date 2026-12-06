import { router } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import { useToggleTask } from '@/hooks'
import { Icon } from '@/icons'
import {
  addDays,
  dateLabel,
  planner,
  plansOn,
  relativeDay,
  routineTimeLabels,
  taskDoneOn,
  taskDueOn,
  timeKey,
  todayKey,
  type Task,
  type WidgetId,
} from '@/model'
import { buildNotices } from '@/notices'
import { Agenda, TaskList, TodayLook } from '@/parts'
import { useStore } from '@/store'
import { radius, space, type, usePalette } from '@/theme'
import { Action, ListGroup, PrivacyNote, ProgressBar, Row, Screen, SectionHead, Small, TextAction } from '@/ui'

const prompts = [
  'What gave you energy today?',
  'What would make tomorrow easier?',
  'What are you looking forward to?',
  'What did you handle well this week?',
  'What do you want to remember about today?',
  'What can you let go of today?',
  'What are you grateful for right now?',
]

export function promptFor(day: string) {
  const start = new Date(Number(day.slice(0, 4)), 0, 1).getTime()
  const index = Math.floor((new Date(`${day}T12:00:00`).getTime() - start) / 86_400_000)
  return prompts[index % prompts.length] ?? prompts[0]!
}

export default function Today() {
  const p = usePalette()
  const store = useStore()
  const { plans, tasks, outfits, outfitPlans, garments, profile, routines, routineLogs, projects } = store
  const today = todayKey()
  const toggle = useToggleTask(today)
  const visiblePlans = profile.spaces.routines ? plans : plans.filter((plan) => plan.kind !== 'routine')
  const unread = buildNotices(store, profile, today).filter((n) => !profile.readNotices.includes(n.key)).length

  const dueTasks = tasks
    .filter((t) => taskDueOn(t, today) || (t.repeat === 'none' && !t.done && !!t.due && t.due < today))
    .sort(byPriority)
  const now = timeKey(new Date())
  const weekOut = addDays(today, 7)
  const nextPlan = visiblePlans
    .filter((x) => x.kind !== 'routine' && ((x.date === today && x.time >= now) || (x.date > today && x.date <= weekOut)))
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))[0]
  const nextTask = nextPlan ? undefined : dueTasks.find((x) => !taskDoneOn(x, today))
  const todaysLooks = outfitPlans.filter((o) => o.date === today)
  const look = outfits.find((o) => o.id === todaysLooks[0]?.outfitId)
  const activeGoals = projects.filter((g) => g.kind === 'goal' && !g.archived).slice(0, 3)
  const comingUp = projects
    .filter((x) => x.kind !== 'goal' && !x.archived && !!x.date && x.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 3)

  const sections: Record<WidgetId, () => React.ReactNode> = {
    agenda: () => (
      <View>
        <SectionHead title="Your agenda">
          <TextAction onPress={() => router.navigate('/planner')}>Plan</TextAction>
        </SectionHead>
        <Agenda
          compact
          plans={plansOn(visiblePlans, today)}
          onPlan={(plan) => router.push({ pathname: '/plan', params: { id: plan.id } })}
          emptyText="Nothing planned today"
        />
      </View>
    ),
    tasks: () => {
      const done = dueTasks.filter((t) => (t.repeat === 'none' ? t.done : t.doneDates.includes(today))).length
      return (
        <View>
          <SectionHead title="Tasks">
            <TextAction onPress={() => router.push('/planner/tasks', { withAnchor: true })}>All tasks</TextAction>
          </SectionHead>
          {dueTasks.length > 0 && <Small style={{ marginBottom: space.s }}>{done} of {dueTasks.length} done today</Small>}
          <TaskList
            compact
            tasks={dueTasks.slice(0, 5)}
            day={today}
            onToggle={toggle}
            onEdit={(task) => router.push({ pathname: '/task', params: { id: task.id } })}
            emptyTitle="Nothing due today"
          />
          {dueTasks.length > 5 ? <Small style={{ marginTop: space.s }}>{`and ${dueTasks.length - 5} more in All tasks`}</Small> : null}
        </View>
      )
    },
    look: () =>
      profile.spaces.wardrobe ? (
        <TodayLook
          look={look}
          garments={garments}
          more={Math.max(0, todaysLooks.length - 1)}
          onOpen={() =>
            look
              ? router.push({ pathname: '/style/outfits/[id]', params: { id: look.id } }, { withAnchor: true })
              : router.push({ pathname: '/style/outfits/calendar', params: { day: today } }, { withAnchor: true })
          }
        />
      ) : null,
    routines: () => {
      if (!profile.spaces.routines || !routines.length) return null
      return (
        <View>
          <SectionHead title="Routines">
            <TextAction onPress={() => router.push('/style/beauty', { withAnchor: true })}>Open</TextAction>
          </SectionHead>
          <ListGroup>
            {routines.map((r) => {
              const log = routineLogs.find((l) => l.routineId === r.id && l.date === today)
              const done = log?.steps.filter((s) => r.steps.some((st) => st.id === s)).length ?? 0
              return (
                <Row
                  key={r.id}
                  icon="sparkle"
                  tone="lilac"
                  title={r.name}
                  subtitle={`${routineTimeLabels[r.when]} · ${done} of ${r.steps.length} steps`}
                  onPress={() => router.push('/style/beauty', { withAnchor: true })}
                />
              )
            })}
          </ListGroup>
        </View>
      )
    },
    journal: () =>
      profile.spaces.journal ? (
        <View>
          <SectionHead title="Journal">
            <PrivacyNote>Only you</PrivacyNote>
          </SectionHead>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Write a journal note. Prompt: ${promptFor(today)}`}
            onPress={() => router.push({ pathname: '/entry', params: { prompt: promptFor(today) } })}
            style={({ pressed }) => ({
              padding: space.l,
              borderRadius: radius.media,
              backgroundColor: pressed ? p.sage : p.fill,
              gap: space.xs,
            })}
          >
            <Text style={[type.body, { color: p.ink }]}>{promptFor(today)}</Text>
            <Small>Tap to write</Small>
          </Pressable>
        </View>
      ) : null,
    goals: () =>
      profile.spaces.goals && activeGoals.length ? (
        <View>
          <SectionHead title="Goals">
            <TextAction onPress={() => router.push('/planner/goals', { withAnchor: true })}>All goals</TextAction>
          </SectionHead>
          <View style={{ gap: space.m }}>
            {activeGoals.map((g) => {
              const total = g.checklist.length
              const done = g.checklist.filter((c) => c.done).length
              return (
                <Pressable
                  key={g.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${g.title}, ${total ? `${done} of ${total} milestones` : 'no milestones yet'}`}
                  onPress={() => router.push({ pathname: '/project', params: { id: g.id, kind: 'goal' } })}
                  style={{ gap: 6, minHeight: 44 }}
                >
                  <Text style={[type.rowTitle, { color: p.ink }]}>{g.title}</Text>
                  {total ? <ProgressBar value={done / total} label={`${g.title} progress`} /> : null}
                  <Small>{total ? `${done} of ${total} milestones` : g.target || 'Add milestones when you’re ready'}</Small>
                </Pressable>
              )
            })}
          </View>
        </View>
      ) : null,
    plans: () =>
      comingUp.length ? (
        <View>
          <SectionHead title="Coming up" />
          <ListGroup>
            {comingUp.map((x) => (
              <Row
                key={x.id}
                icon={planner[x.kind].icon}
                title={x.title}
                subtitle={[relativeDay(x.date, today), x.place].filter(Boolean).join(' · ')}
                onPress={() => router.push({ pathname: '/project', params: { id: x.id, kind: x.kind } })}
              />
            ))}
          </ListGroup>
        </View>
      ) : null,
  }

  return (
    <Screen>
      <View>
        <Text accessibilityRole="header" style={[type.greeting, { color: p.ink }]}>
          {profile.name ? `Hello, ${profile.name}` : 'Hello'}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: space.xs }}>
          <Icon name="calendar" size={16} color={p.muted} />
          <Small>{dateLabel(today)}</Small>
        </View>
        {unread ? (
          <View style={{ flexDirection: 'row', marginTop: space.xs }}>
            <TextAction icon="right" onPress={() => router.push('/today/inbox')}>
              {`${unread} new ${unread === 1 ? 'notification' : 'notifications'}`}
            </TextAction>
          </View>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', gap: space.s }}>
        <Action secondary icon="tasks" style={{ flex: 1 }} onPress={() => router.push({ pathname: '/task', params: { due: today } })}>
          Task
        </Action>
        {profile.spaces.journal ? (
          <Action secondary icon="journal" style={{ flex: 1 }} onPress={() => router.push('/entry')}>
            Journal
          </Action>
        ) : null}
        {profile.spaces.wardrobe ? (
          <Action secondary icon="shirt" style={{ flex: 1 }} onPress={() => router.push({ pathname: '/outfit-plan', params: { day: today } })}>
            Outfit
          </Action>
        ) : null}
      </View>
      {nextPlan || nextTask ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            nextPlan
              ? `Next up: ${nextPlan.title}, ${relativeDay(nextPlan.date, today)} at ${nextPlan.time}`
              : `Next up: ${nextTask!.title}`
          }
          onPress={() =>
            nextPlan
              ? router.push({ pathname: '/plan', params: { id: nextPlan.id } })
              : router.push({ pathname: '/task', params: { id: nextTask!.id } })
          }
          style={({ pressed }) => ({
            padding: space.l,
            borderRadius: radius.media,
            backgroundColor: pressed ? p.fill : p.sage,
            gap: space.xs,
          })}
        >
          <Small>Next up</Small>
          <Text style={[type.section, { color: p.ink }]}>{nextPlan ? nextPlan.title : nextTask!.title}</Text>
          <Text style={[type.body, { color: p.muted }]}>
            {nextPlan
              ? [`${relativeDay(nextPlan.date, today)} at ${nextPlan.time}`, nextPlan.location].filter(Boolean).join(' · ')
              : nextTask!.priority === 'high'
                ? 'Task due today · high priority'
                : 'Task due today'}
          </Text>
        </Pressable>
      ) : null}
      {profile.widgets.filter((w) => w.visible).map((w) => {
        const node = sections[w.id]()
        return node ? <View key={w.id}>{node}</View> : null
      })}
    </Screen>
  )
}

const rank = { high: 0, normal: 1, low: 2 } as const
function byPriority(a: Task, b: Task) {
  return rank[a.priority] - rank[b.priority] || a.title.localeCompare(b.title)
}
