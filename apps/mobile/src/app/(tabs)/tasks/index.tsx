import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useToggleTask } from '@/hooks'
import { Icon } from '@/icons'
import { Card, CircleButton, DateRail, LinkText, ScheduleRow, StatusChip, TabScreen, TaskRow, splitTime } from '@/kit'
import {
  addDays,
  dateLabel,
  plansOn,
  readDate,
  taskCategoryLabels,
  taskDoneOn,
  taskDueOn,
  todayKey,
  type Plan,
  type Task,
} from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'

type Filter = 'all' | 'todo' | 'done'
type Part = { key: string; title: string; plans: Plan[]; tasks: Task[] }

const kindLabels = { appointment: 'Appointment', event: 'Event', routine: 'Routine' } as const

// T02: the selected day and filter drive one sectioned agenda. Task counts never include appointments.
export default function Tasks() {
  const p = usePalette()
  const { tasks, plans, profile } = useStore()
  const today = todayKey()
  const [day, setDay] = useState(today)
  const [filter, setFilter] = useState<Filter>('all')
  const toggle = useToggleTask(day)

  const monday = addDays(day, -((readDate(day).getDay() + 6) % 7))
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i))

  const dayTasks = tasks.filter((t) => taskDueOn(t, day))
  const doneCount = dayTasks.filter((t) => taskDoneOn(t, day)).length
  const shownTasks = dayTasks.filter((t) => (filter === 'all' ? true : filter === 'done' ? taskDoneOn(t, day) : !taskDoneOn(t, day)))
  const dayPlans = filter === 'done' ? [] : plansOn(profile.spaces.routines ? plans : plans.filter((x) => x.kind !== 'routine'), day)

  const parts: Part[] = [
    { key: 'morning', title: 'Morning', plans: [], tasks: [] },
    { key: 'afternoon', title: 'Afternoon', plans: [], tasks: [] },
    { key: 'evening', title: 'Evening', plans: [], tasks: [] },
    { key: 'anytime', title: 'Any time', plans: [], tasks: [] },
  ]
  const slot = (time: string) => (!time ? 3 : time < '12:00' ? 0 : time < '17:00' ? 1 : 2)
  for (const plan of dayPlans) parts[slot(plan.time)]!.plans.push(plan)
  for (const task of shownTasks.sort(byTime)) parts[slot(task.time)]!.tasks.push(task)

  // Overdue and unscheduled tasks stay reachable from today, never hidden behind a date.
  const isToday = day === today
  const overdue =
    isToday && filter !== 'done'
      ? tasks.filter((t) => !t.archived && t.repeat === 'none' && !t.done && !!t.due && t.due < today).sort(byTime)
      : []
  const undated =
    isToday && filter !== 'done' ? tasks.filter((t) => !t.archived && t.repeat === 'none' && !t.done && !t.due) : []

  const empty = !parts.some((x) => x.plans.length || x.tasks.length) && !overdue.length && !undated.length
  const weekday = isToday ? 'Today' : dateLabel(day, { weekday: 'long' })

  const header = (
    <View style={{ gap: space.m }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
        <Text accessibilityRole="header" style={[type.title, { color: p.ink, flex: 1 }]}>
          Tasks
        </Text>
        <CircleButton icon="search" label="Search" onPress={() => router.push('/search')} />
        <CircleButton icon="plus" label="New task" filled onPress={() => router.push({ pathname: '/task', params: { due: day } })} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous week"
          onPress={() => setDay(addDays(day, -7))}
          style={{ width: 36, height: 44, justifyContent: 'center' }}
        >
          <Icon name="left" size={20} color={p.ink} />
        </Pressable>
        <Text style={[type.rowTitle, { color: p.ink }]}>{dateLabel(day, { month: 'long', year: 'numeric' })}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next week"
          onPress={() => setDay(addDays(day, 7))}
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name="right" size={20} color={p.ink} />
        </Pressable>
        <View style={{ flex: 1 }} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open calendar"
          onPress={() => router.push({ pathname: '/tasks/calendar', params: { day } })}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            minHeight: 44,
            paddingHorizontal: space.l,
            borderRadius: 22,
            backgroundColor: pressed ? p.fill : p.surface,
          })}
        >
          <Icon name="calendar" size={18} color={p.ink} />
          <Text style={{ fontSize: 15, fontWeight: '500', color: p.ink }}>Calendar</Text>
        </Pressable>
      </View>
      <DateRail days={week} value={day} onChange={setDay} today={today} />
    </View>
  )

  return (
    <TabScreen header={header}>
      <View style={{ gap: space.m }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text accessibilityRole="header" style={[type.section, { color: p.ink, fontWeight: '500', flexShrink: 1 }]}>
            {isToday ? 'Today’s plan' : `${weekday}’s plan`}
          </Text>
          {isToday ? null : <LinkText onPress={() => setDay(today)}>Back to today</LinkText>}
        </View>
        <View style={{ flexDirection: 'row', gap: space.s }}>
          <StatusChip label="All" count={dayTasks.length} selected={filter === 'all'} onPress={() => setFilter('all')} />
          <StatusChip label="To do" count={dayTasks.length - doneCount} selected={filter === 'todo'} onPress={() => setFilter('todo')} />
          <StatusChip label="Completed" count={doneCount} selected={filter === 'done'} onPress={() => setFilter('done')} />
        </View>
      </View>

      {overdue.length ? <Group title="Overdue" count={count(0, overdue.length)} tasks={overdue} day={day} toggle={toggle} today={today} /> : null}

      {parts.map((part) =>
        part.plans.length || part.tasks.length ? (
          <Group key={part.key} title={part.title} count={count(part.plans.length, part.tasks.length)} plans={part.plans} tasks={part.tasks} day={day} toggle={toggle} today={today} />
        ) : null,
      )}

      {undated.length ? <Group title="No date" count={count(0, undated.length)} tasks={undated} day={day} toggle={toggle} today={today} /> : null}

      {empty ? (
        <Card
          label={filter === 'done' ? 'Nothing completed yet' : `Nothing planned for ${weekday}. Add a task`}
          onPress={filter === 'done' ? undefined : () => router.push({ pathname: '/task', params: { due: day } })}
          style={{ alignItems: 'center', gap: space.s, paddingVertical: space.xxl }}
        >
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: p.sage, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={filter === 'done' ? 'check' : 'plus'} size={22} color={p.accent} />
          </View>
          <Text style={[type.rowTitle, { color: p.ink }]}>{filter === 'done' ? 'Nothing completed yet' : 'A free day'}</Text>
          {filter === 'done' ? null : <Text style={[type.small, { color: p.muted }]}>Tap to add a task</Text>}
        </Card>
      ) : null}

      <View style={{ alignItems: 'flex-start' }}>
        <LinkText onPress={() => router.push('/tasks/all')}>All tasks and habits</LinkText>
      </View>
    </TabScreen>
  )
}

function Group({
  title,
  count: label,
  plans = [],
  tasks,
  day,
  today,
  toggle,
}: {
  title: string
  count: string
  plans?: Plan[]
  tasks: Task[]
  day: string
  today: string
  toggle: (task: Task) => void
}) {
  const p = usePalette()
  return (
    <View style={{ gap: space.m }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Text accessibilityRole="header" style={[type.rowTitle, { color: p.ink, fontSize: 17 }]}>
          {title}
        </Text>
        <Text style={[type.small, { color: p.muted, fontSize: 13 }]}>{label}</Text>
      </View>
      {plans.map((plan) => (
        <ScheduleRow
          key={plan.id}
          time={plan.time}
          title={plan.title}
          meta={[kindLabels[plan.kind], duration(plan), plan.location].filter(Boolean).join('  •  ')}
          onPress={() => router.push({ pathname: '/plan', params: { id: plan.id } })}
        />
      ))}
      {tasks.length ? (
        <Card style={{ padding: 0, paddingVertical: space.xs }}>
          {tasks.map((t, i) => (
            <TaskRow
              key={t.id}
              divider={i > 0}
              title={t.title}
              meta={meta(t, day, today)}
              done={taskDoneOn(t, day)}
              onToggle={() => toggle(t)}
              onOpen={() => router.push({ pathname: '/task', params: { id: t.id } })}
            />
          ))}
        </Card>
      ) : null}
    </View>
  )
}

function count(plans: number, tasks: number) {
  const parts: string[] = []
  if (plans) parts.push(`${plans} ${plans === 1 ? 'commitment' : 'commitments'}`)
  if (tasks) parts.push(`${tasks} ${tasks === 1 ? 'task' : 'tasks'}`)
  return parts.join(', ')
}

function duration(plan: Plan) {
  if (!plan.end) return ''
  const [h1 = 0, m1 = 0] = plan.time.split(':').map(Number)
  const [h2 = 0, m2 = 0] = plan.end.split(':').map(Number)
  const minutes = h2 * 60 + m2 - (h1 * 60 + m1)
  return minutes > 0 ? `${minutes} min` : ''
}

function meta(task: Task, day: string, today: string) {
  const parts: string[] = []
  if (task.category) parts.push(taskCategoryLabels[task.category])
  if (task.repeat === 'none' && task.due && task.due < today && !task.done) parts.push(`Was due ${dateLabel(task.due, { day: 'numeric', month: 'short' })}`)
  else if (task.time) parts.push(splitTime(task.time).join(' '))
  if (task.priority === 'high') parts.push('High priority')
  if (task.repeat !== 'none') parts.push(task.repeat === 'daily' ? 'Every day' : task.repeat === 'weekly' ? 'Every week' : 'Every month')
  if (!parts.length && day === today && !task.due) parts.push('No date')
  return parts.join('  •  ')
}

const rank = { high: 0, normal: 1, low: 2 } as const
function byTime(a: Task, b: Task) {
  return (a.time || '99').localeCompare(b.time || '99') || rank[a.priority] - rank[b.priority] || a.title.localeCompare(b.title)
}
