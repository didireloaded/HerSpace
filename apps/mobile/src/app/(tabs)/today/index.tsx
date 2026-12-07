import { router } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import { useToggleTask } from '@/hooks'
import { Icon } from '@/icons'
import { Bar, Card, CircleButton, LinkText, ProgressRing, SectionTitle, TabScreen, TaskRow, splitTime } from '@/kit'
import {
  addDays,
  dateLabel,
  relativeDay,
  routineTimeLabels,
  taskCategoryLabels,
  taskDoneOn,
  taskDueOn,
  timeKey,
  todayKey,
  type Plan,
  type Task,
} from '@/model'
import { buildNotices } from '@/notices'
import { useStore } from '@/store'
import { suggestionHref, useSuggestions } from '@/suggest'
import { space, type, usePalette } from '@/theme'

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

// T01: one glance answers what needs attention today. Next commitment, real progress, a short list.
export default function Today() {
  const p = usePalette()
  const store = useStore()
  const { plans, tasks, outfits, outfitPlans, profile, routines, routineLogs } = store
  const today = todayKey()
  const toggle = useToggleTask(today)
  const { suggestion, record } = useSuggestions()
  const unread = buildNotices(store, profile, today).filter((n) => !profile.readNotices.includes(n.key)).length
  const visible = (id: string) => profile.widgets.some((w) => w.id === id && w.visible)

  // Progress counts tasks due today only. Appointments and overdue items never inflate it.
  const dueToday = tasks.filter((t) => !t.archived && taskDueOn(t, today))
  const doneToday = dueToday.filter((t) => taskDoneOn(t, today)).length
  const overdue = tasks.filter((t) => !t.archived && t.repeat === 'none' && !t.done && !!t.due && t.due < today)
  const list = [...overdue, ...dueToday.filter((t) => !taskDoneOn(t, today))].sort(byTime).slice(0, 4)

  const now = timeKey(new Date())
  const weekOut = addDays(today, 7)
  const visiblePlans = profile.spaces.routines ? plans : plans.filter((x) => x.kind !== 'routine')
  const next = visiblePlans
    .filter((x) => x.kind !== 'routine' && ((x.date === today && x.time >= now) || (x.date > today && x.date <= weekOut)))
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))[0]

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const initial = profile.name.trim().charAt(0).toUpperCase()

  const routine = profile.spaces.routines && visible('routines') ? nextRoutine(routines, routineLogs, today) : undefined
  const lookPlan = profile.spaces.wardrobe && visible('look') ? outfitPlans.find((o) => o.date === today) : undefined
  const look = outfits.find((o) => o.id === lookPlan?.outfitId)

  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Profile and settings"
        onPress={() => router.push('/settings')}
        style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: p.sage, alignItems: 'center', justifyContent: 'center' }}
      >
        {initial ? (
          <Text style={{ fontSize: 20, fontWeight: '500', color: p.accent }}>{initial}</Text>
        ) : (
          <Icon name="user" size={22} color={p.accent} />
        )}
      </Pressable>
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={[type.greeting, { color: p.ink }]}>
          {profile.name.trim() ? `${greeting}, ${profile.name.trim()}` : greeting}
        </Text>
        <Text numberOfLines={1} style={[type.small, { color: p.muted, fontSize: 13 }]}>
          {dateLabel(today)}
        </Text>
      </View>
      <CircleButton icon="plus" label="Create" filled onPress={() => router.push('/add')} />
      <View>
        <CircleButton icon="bell" label={unread ? `Notifications, ${unread} new` : 'Notifications'} onPress={() => router.push('/today/inbox')} />
        {unread ? (
          <View
            pointerEvents="none"
            style={{ position: 'absolute', top: 10, right: 11, width: 9, height: 9, borderRadius: 5, backgroundColor: p.brand, borderWidth: 1.5, borderColor: p.surface }}
          />
        ) : null}
      </View>
    </View>
  )

  return (
    <TabScreen header={header}>
      <Text accessibilityRole="header" style={[type.title, { color: p.ink, marginTop: -space.s }]}>
        {'Your day,\nat a glance.'}
      </Text>

      <View style={{ gap: space.m }}>
        {next ? (
          <Card
            label={`Up next: ${next.title}, ${when(next, today)}`}
            onPress={() => router.push({ pathname: '/plan', params: { id: next.id } })}
            style={{ flexDirection: 'row', alignItems: 'center', minHeight: 116, gap: space.m }}
          >
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[type.label, { color: p.accent, fontSize: 13 }]}>Up next</Text>
              <Text numberOfLines={2} style={[type.section, { color: p.ink, fontWeight: '500' }]}>
                {next.title}
              </Text>
              <Text style={[type.small, { color: p.muted }]}>{when(next, today)}</Text>
            </View>
            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: p.sage, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="right" size={20} color={p.accent} />
            </View>
          </Card>
        ) : (
          <Card
            label="Nothing scheduled. Add an appointment"
            onPress={() => router.push({ pathname: '/plan', params: { day: today } })}
            style={{ flexDirection: 'row', alignItems: 'center', minHeight: 88, gap: space.m }}
          >
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[type.label, { color: p.accent, fontSize: 13 }]}>Up next</Text>
              <Text style={[type.cardTitle, { color: p.ink, fontWeight: '500' }]}>Nothing scheduled</Text>
            </View>
            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: p.sage, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="plus" size={20} color={p.accent} />
            </View>
          </Card>
        )}

        <Card
          label={dueToday.length ? `Today's progress, ${doneToday} of ${dueToday.length} ${dueToday.length === 1 ? 'task' : 'tasks'} completed` : 'No tasks planned for today'}
          onPress={() => router.navigate('/tasks')}
          style={{ flexDirection: 'row', alignItems: 'center', gap: space.xl, minHeight: 126 }}
        >
          <ProgressRing done={doneToday} total={dueToday.length} />
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={[type.cardTitle, { color: p.ink, fontWeight: '500' }]}>Today’s progress</Text>
            <Text style={[type.small, { color: p.muted }]}>
              {dueToday.length ? `${doneToday} of ${dueToday.length} ${dueToday.length === 1 ? 'task' : 'tasks'} completed` : 'No tasks planned'}
            </Text>
            {dueToday.length ? <Bar value={doneToday / dueToday.length} /> : null}
          </View>
        </Card>

        {suggestion ? (
          <Card style={{ gap: space.m }}>
            <View style={{ gap: 4 }}>
              <Text style={[type.label, { color: p.accent, fontSize: 13 }]}>Suggestion</Text>
              <Text numberOfLines={2} style={[type.cardTitle, { color: p.ink, fontWeight: '500' }]}>
                {suggestion.title}
              </Text>
              <Text style={[type.small, { color: p.muted }]}>{suggestion.reason}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xl }}>
              <LinkText
                onPress={() => {
                  void record(suggestion, 'used').catch(() => undefined)
                  router.push(suggestionHref(suggestion))
                }}
              >
                {suggestion.action}
              </LinkText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Not now: ${suggestion.title}`}
                hitSlop={8}
                onPress={() => void record(suggestion, 'dismissed').catch(() => undefined)}
                style={{ minHeight: 44, justifyContent: 'center' }}
              >
                <Text style={{ color: p.muted, fontSize: 15, fontWeight: '500' }}>Not now</Text>
              </Pressable>
            </View>
          </Card>
        ) : null}
      </View>

      <View>
        <SectionTitle title="On your list">
          <LinkText onPress={() => router.navigate('/tasks')}>See all</LinkText>
        </SectionTitle>
        {list.length ? (
          <Card style={{ padding: 0, paddingVertical: space.xs }}>
            {list.map((t, i) => (
              <TaskRow
                key={t.id}
                divider={i > 0}
                title={t.title}
                meta={meta(t, today)}
                done={taskDoneOn(t, today)}
                onToggle={() => toggle(t)}
                onOpen={() => router.push({ pathname: '/task', params: { id: t.id } })}
              />
            ))}
          </Card>
        ) : (
          <Card
            label="Your list is clear. Add a task"
            onPress={() => router.push({ pathname: '/task', params: { due: today } })}
            style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 64 }}
          >
            <Icon name="check" size={20} color={p.accent} />
            <Text style={[type.body, { flex: 1, color: p.ink }]}>{dueToday.length ? 'All done for today' : 'Your list is clear'}</Text>
            <Icon name="plus" size={20} color={p.accent} />
          </Card>
        )}
      </View>

      {routine ? (
        <Summary title="Your routine" line={routine} onPress={() => router.push('/style/beauty', { withAnchor: true })} />
      ) : null}
      {lookPlan ? (
        <Summary
          title="Today’s look"
          line={look?.name || 'Outfit planned'}
          onPress={() =>
            look
              ? router.push({ pathname: '/style/outfits/[id]', params: { id: look.id } }, { withAnchor: true })
              : router.push({ pathname: '/style/outfits/calendar', params: { day: today } }, { withAnchor: true })
          }
        />
      ) : null}
    </TabScreen>
  )
}

// A quiet lower summary: one heading, one line, the whole block opens the module.
function Summary({ title, line, onPress }: { title: string; line: string; onPress: () => void }) {
  const p = usePalette()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}: ${line}`}
      onPress={onPress}
      style={({ pressed }) => ({ gap: 4, minHeight: 44, opacity: pressed ? 0.6 : 1 })}
    >
      <Text style={[type.section, { color: p.ink, fontWeight: '500' }]}>{title}</Text>
      <Text style={[type.small, { color: p.muted }]}>{line}</Text>
    </Pressable>
  )
}

function when(plan: Plan, today: string) {
  const [clock, half] = splitTime(plan.time)
  const start = `${clock} ${half}`
  const day = plan.date === today ? '' : `${relativeDay(plan.date, today)}, `
  const minutes = plan.end ? toMinutes(plan.end) - toMinutes(plan.time) : 0
  return minutes > 0 ? `${day}${start}  •  ${minutes} min` : `${day}${start}`
}

function toMinutes(time: string) {
  const [h = 0, m = 0] = time.split(':').map(Number)
  return h * 60 + m
}

function meta(task: Task, today: string) {
  const parts: string[] = []
  if (task.category) parts.push(taskCategoryLabels[task.category])
  if (task.repeat === 'none' && task.due && task.due < today) parts.push('Overdue')
  else if (task.time) parts.push(splitTime(task.time).join(' '))
  else parts.push('Due today')
  return parts.join('  •  ')
}

function nextRoutine(
  routines: ReturnType<typeof useStore>['routines'],
  logs: ReturnType<typeof useStore>['routineLogs'],
  today: string,
) {
  const open = routines.find((r) => {
    const log = logs.find((l) => l.routineId === r.id && l.date === today)
    return (log?.steps.length ?? 0) < r.steps.length
  })
  if (!open) return routines.length ? 'All routines done today' : undefined
  return `${open.name}, ${routineTimeLabels[open.when].toLowerCase()}`
}

const rank = { high: 0, normal: 1, low: 2 } as const
function byTime(a: Task, b: Task) {
  return (a.time || '99').localeCompare(b.time || '99') || rank[a.priority] - rank[b.priority] || a.title.localeCompare(b.title)
}
