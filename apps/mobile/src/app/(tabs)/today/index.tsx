import { router } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import { useToggleTask } from '@/hooks'
import { Icon } from '@/icons'
import {
  dateLabel,
  planner,
  plansOn,
  routineTimeLabels,
  taskDueOn,
  todayKey,
  type Task,
  type WidgetId,
} from '@/model'
import { buildNotices } from '@/notices'
import { Agenda, JournalCard, TaskList, TodayLook } from '@/parts'
import { useStore } from '@/store'
import { radius, space, type, usePalette } from '@/theme'
import { ListGroup, PrivacyNote, ProgressBar, Row, Screen, SectionHead, Small, TextAction } from '@/ui'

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
  const todaysLooks = outfitPlans.filter((o) => o.date === today)
  const look = outfits.find((o) => o.id === todaysLooks[0]?.outfitId)
  const activeGoals = projects.filter((g) => g.kind === 'goal' && !g.archived).slice(0, 3)

  const sections: Record<WidgetId, () => React.ReactNode> = {
    agenda: () => (
      <View>
        <SectionHead title="Your agenda">
          <TextAction onPress={() => router.push({ pathname: '/today/day', params: { day: today } })}>Day view</TextAction>
        </SectionHead>
        <Agenda
          plans={plansOn(visiblePlans, today)}
          onPlan={(plan) => router.push({ pathname: '/plan', params: { id: plan.id } })}
          emptyText="Tap + at the top to add an event or routine."
        />
      </View>
    ),
    tasks: () => {
      const done = dueTasks.filter((t) => (t.repeat === 'none' ? t.done : t.doneDates.includes(today))).length
      return (
        <View>
          <SectionHead title="Tasks and habits">
            <TextAction onPress={() => router.push('/today/tasks')}>All tasks</TextAction>
          </SectionHead>
          {dueTasks.length > 0 && <Small style={{ marginBottom: space.s }}>{done} of {dueTasks.length} done today</Small>}
          <TaskList
            tasks={dueTasks}
            day={today}
            onToggle={toggle}
            onEdit={(task) => router.push({ pathname: '/task', params: { id: task.id } })}
            emptyTitle="Nothing due today"
            emptyText="Tasks with today’s date and your daily habits show here."
          />
          <TextAction icon="plus" onPress={() => router.push({ pathname: '/task', params: { due: today } })}>
            Add task
          </TextAction>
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
              ? router.push({ pathname: '/style/outfits/[id]', params: { id: look.id } })
              : router.push({ pathname: '/style/outfits/calendar', params: { day: today } })
          }
        />
      ) : null,
    routines: () => {
      if (!profile.spaces.routines || !routines.length) return null
      return (
        <View>
          <SectionHead title="Routines">
            <TextAction onPress={() => router.push('/style/beauty')}>Open</TextAction>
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
                  onPress={() => router.push('/style/beauty')}
                />
              )
            })}
          </ListGroup>
        </View>
      )
    },
    journal: () =>
      profile.spaces.journal ? (
        <View style={{ gap: space.s }}>
          <SectionHead title="Private journal">
            <PrivacyNote>Only you</PrivacyNote>
          </SectionHead>
          <JournalCard onWrite={() => router.push('/entry')} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Daily note prompt: ${promptFor(today)}`}
            onPress={() => router.push({ pathname: '/entry', params: { prompt: promptFor(today) } })}
            style={({ pressed }) => ({
              padding: space.m,
              borderRadius: radius.control,
              backgroundColor: pressed ? p.sage : p.fill,
              gap: 4,
            })}
          >
            <Small>Daily note</Small>
            <Text style={[type.body, { color: p.ink }]}>{promptFor(today)}</Text>
          </Pressable>
          <TextAction onPress={() => router.push('/mood')}>Check in with your mood</TextAction>
        </View>
      ) : null,
    goals: () =>
      profile.spaces.goals && activeGoals.length ? (
        <View>
          <SectionHead title="Goals">
            <TextAction onPress={() => router.push('/life/goals')}>All goals</TextAction>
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
    plans: () => (
      <View>
        <SectionHead title="Plan ahead" />
        <ListGroup>
          {(['trip', 'occasion'] as const).map((kind) => (
            <Row
              key={kind}
              icon={planner[kind].icon}
              title={planner[kind].page}
              subtitle={planner[kind].detail}
              onPress={() => router.push({ pathname: '/life/projects/[kind]', params: { kind } })}
            />
          ))}
        </ListGroup>
      </View>
    ),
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
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: space.xs, columnGap: space.l }}>
          <TextAction icon="right" onPress={() => router.push('/today/inbox')}>
            {unread ? `${unread} new ${unread === 1 ? "notification" : "notifications"}` : "Notifications"}
          </TextAction>
          <TextAction icon="right" onPress={() => router.push('/today/calendar')}>
            My calendar
          </TextAction>
        </View>
      </View>
      {profile.widgets.filter((w) => w.visible).map((w) => {
        const node = sections[w.id]()
        return node ? <View key={w.id}>{node}</View> : null
      })}
      <TextAction icon="sliders" onPress={() => router.push('/today/customise')}>
        Customise Today
      </TextAction>
    </Screen>
  )
}

const rank = { high: 0, normal: 1, low: 2 } as const
function byPriority(a: Task, b: Task) {
  return rank[a.priority] - rank[b.priority] || a.title.localeCompare(b.title)
}
