import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useToggleTask } from '@/hooks'
import { Icon } from '@/icons'
import {
  addDays,
  dateLabel,
  planner,
  plansOn,
  readDate,
  relativeDay,
  taskDueOn,
  todayKey,
} from '@/model'
import { Agenda, TaskList } from '@/parts'
import { useStore } from '@/store'
import { radius, space, type, usePalette } from '@/theme'
import { EmptyLine, ListGroup, ProgressBar, Row, Screen, SectionHead, Small, TextAction } from '@/ui'

// Plan tab: opens on the week so there is something to check; calendar, tasks, goals, trips and occasions live here.
export default function Plan() {
  const p = usePalette()
  const { plans, tasks, projects, profile } = useStore()
  const today = todayKey()
  const [day, setDay] = useState(today)
  const toggle = useToggleTask(day)
  const weekStart = addDays(day, -((readDate(day).getDay() + 6) % 7))
  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  const visiblePlans = profile.spaces.routines ? plans : plans.filter((plan) => plan.kind !== 'routine')
  const dayPlans = plansOn(visiblePlans, day)
  const dayTasks = tasks.filter((t) => taskDueOn(t, day))
  const goals = projects.filter((g) => g.kind === 'goal' && !g.archived).slice(0, 3)
  const comingUp = projects
    .filter((x) => x.kind !== 'goal' && !x.archived && !!x.date && x.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 3)

  return (
    <Screen>
      <View style={{ gap: space.m }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={[type.section, { color: p.ink }]}>{dateLabel(day, { month: 'long', year: 'numeric' })}</Text>
          <View style={{ flexDirection: 'row' }}>
            <WeekButton icon="left" label="Previous week" onPress={() => setDay(addDays(day, -7))} />
            <WeekButton icon="right" label="Next week" onPress={() => setDay(addDays(day, 7))} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: space.xs }}>
          {week.map((d) => {
            const selected = d === day
            const isToday = d === today
            const busy = plansOn(visiblePlans, d).length > 0 || tasks.some((t) => taskDueOn(t, d))
            return (
              <Pressable
                key={d}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`${dateLabel(d)}${isToday ? ', today' : ''}${busy ? ', has plans' : ''}`}
                onPress={() => setDay(d)}
                style={({ pressed }) => ({
                  flex: 1,
                  minHeight: 64,
                  borderRadius: radius.control,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 2,
                  backgroundColor: selected ? p.accent : pressed ? p.fill : 'transparent',
                })}
              >
                <Text style={[type.small, { color: selected ? p.onAccent : p.muted }]}>
                  {dateLabel(d, { weekday: 'narrow' })}
                </Text>
                <Text
                  style={{
                    fontSize: 17,
                    lineHeight: 22,
                    fontWeight: isToday || selected ? '600' : '400',
                    color: selected ? p.onAccent : isToday ? p.accent : p.ink,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {readDate(d).getDate()}
                </Text>
                <View
                  style={{
                    width: 4,
                    height: 4,
                    borderRadius: 2,
                    backgroundColor: busy ? (selected ? p.onAccent : p.accent) : 'transparent',
                  }}
                />
              </Pressable>
            )
          })}
        </View>
        {day !== today ? (
          <View style={{ flexDirection: 'row' }}>
            <TextAction onPress={() => setDay(today)}>Back to today</TextAction>
          </View>
        ) : null}
      </View>

      <View>
        <SectionHead title={day === today ? 'Today' : dateLabel(day)}>
          <TextAction onPress={() => router.push('/planner/calendar')}>Month</TextAction>
        </SectionHead>
        <Agenda
          compact
          plans={dayPlans}
          onPlan={(plan) => router.push({ pathname: '/plan', params: { id: plan.id } })}
          emptyText="Nothing planned"
        />
      </View>

      <View>
        <SectionHead title="Tasks">
          <TextAction onPress={() => router.push('/planner/tasks')}>All tasks</TextAction>
        </SectionHead>
        <TaskList
          compact
          tasks={dayTasks}
          day={day}
          onToggle={toggle}
          onEdit={(task) => router.push({ pathname: '/task', params: { id: task.id } })}
          emptyTitle="Nothing due"
        />
        <TextAction icon="plus" onPress={() => router.push({ pathname: '/task', params: { due: day } })}>
          Add task
        </TextAction>
      </View>

      {profile.spaces.goals ? (
        <View>
          <SectionHead title="Goals">
            <TextAction onPress={() => router.push('/planner/goals')}>All goals</TextAction>
          </SectionHead>
          {goals.length ? (
            <View style={{ gap: space.l }}>
              {goals.map((g) => {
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
                    <Small>{total ? `${done} of ${total} milestones` : g.target || 'No milestones yet'}</Small>
                  </Pressable>
                )
              })}
            </View>
          ) : (
            <EmptyLine>No goals yet</EmptyLine>
          )}
        </View>
      ) : null}

      <View>
        <SectionHead title="Coming up">
          <View style={{ flexDirection: 'row', gap: space.l }}>
            <TextAction onPress={() => router.push({ pathname: '/planner/projects/[kind]', params: { kind: 'trip' } })}>
              Trips
            </TextAction>
            <TextAction onPress={() => router.push({ pathname: '/planner/projects/[kind]', params: { kind: 'occasion' } })}>
              Occasions
            </TextAction>
          </View>
        </SectionHead>
        {comingUp.length ? (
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
        ) : (
          <EmptyLine>No trips or occasions planned</EmptyLine>
        )}
      </View>

    </Screen>
  )
}

function WeekButton({ icon, label, onPress }: { icon: 'left' | 'right'; label: string; onPress: () => void }) {
  const p = usePalette()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.5 : 1 })}
    >
      <Icon name={icon} color={p.accent} />
    </Pressable>
  )
}
