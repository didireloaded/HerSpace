import { router } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { useToggleTask } from '@/hooks'
import { addDays, taskDoneOn, taskDueOn, todayKey, type Task } from '@/model'
import { TaskList } from '@/parts'
import { useStore } from '@/store'
import { space } from '@/theme'
import { Action, Chip, Empty, Screen, SectionHead, Small } from '@/ui'

type View_ = 'open' | 'habits' | 'done' | 'archived'

export default function Tasks() {
  const { tasks } = useStore()
  const today = todayKey()
  const tomorrow = addDays(today, 1)
  const toggleToday = useToggleTask(today)
  const toggleTomorrow = useToggleTask(tomorrow)
  const [view, setView] = useState<View_>('open')
  const live = tasks.filter((t) => !t.archived)
  const once = live.filter((t) => t.repeat === 'none')
  const habits = live.filter((t) => t.repeat !== 'none')
  const edit = (t: Task) => router.push({ pathname: '/task', params: { id: t.id } })

  const overdue = once.filter((t) => !t.done && t.due && t.due < today)
  const dueToday = live.filter((t) => taskDueOn(t, today))
  const dueTomorrow = live.filter((t) => taskDueOn(t, tomorrow) && !taskDoneOn(t, tomorrow))
  const later = once.filter((t) => !t.done && t.due > tomorrow)
  const someday = once.filter((t) => !t.done && !t.due)

  return (
    <Screen>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
        {(['open', 'habits', 'done', 'archived'] as const).map((v) => (
          <Chip key={v} label={{ open: 'To do', habits: 'Habits', done: 'Done', archived: 'Archived' }[v]} selected={view === v} onPress={() => setView(v)} />
        ))}
      </View>
      <Action icon="plus" onPress={() => router.push({ pathname: '/task', params: view === 'habits' ? { repeat: 'daily' } : { due: today } })}>
        {view === 'habits' ? 'Add habit' : 'Add task'}
      </Action>

      {view === 'open' && (
        <>
          {overdue.length > 0 && (
            <View>
              <SectionHead title="Overdue" />
              <TaskList tasks={overdue} day={today} onToggle={toggleToday} onEdit={edit} />
            </View>
          )}
          <View>
            <SectionHead title="Today" />
            <TaskList tasks={dueToday} day={today} onToggle={toggleToday} onEdit={edit} emptyTitle="Nothing due today" emptyText="Give a task today’s date, or add a daily habit." />
          </View>
          <View>
            <SectionHead title="Tomorrow" />
            <TaskList tasks={dueTomorrow} day={tomorrow} onToggle={toggleTomorrow} onEdit={edit} emptyTitle="Nothing due tomorrow" emptyText="Tasks dated tomorrow show here." />
          </View>
          {later.length > 0 && (
            <View>
              <SectionHead title="Later" />
              <TaskList tasks={later} day={today} onToggle={toggleToday} onEdit={edit} />
            </View>
          )}
          {someday.length > 0 && (
            <View>
              <SectionHead title="No date" />
              <TaskList tasks={someday} day={today} onToggle={toggleToday} onEdit={edit} />
            </View>
          )}
        </>
      )}

      {view === 'habits' && (
        <View>
          <SectionHead title="Your habits" />
          <Small style={{ marginBottom: space.s }}>Each day is checked off on its own, so a missed day never resets your history.</Small>
          <TaskList tasks={habits} day={today} onToggle={toggleToday} onEdit={edit} emptyTitle="No habits yet" emptyText="A habit is a task that repeats every day, week or month." />
        </View>
      )}

      {view === 'done' && (
        <View>
          <SectionHead title="Completed tasks" />
          <TaskList tasks={once.filter((t) => t.done)} day={today} onToggle={toggleToday} onEdit={edit} emptyTitle="Nothing completed yet" emptyText="Tasks you check off appear here. You can uncheck them at any time." />
        </View>
      )}

      {view === 'archived' &&
        (tasks.some((t) => t.archived) ? (
          <View>
            <SectionHead title="Archived" />
            <TaskList tasks={tasks.filter((t) => t.archived)} day={today} onToggle={toggleToday} onEdit={edit} />
          </View>
        ) : (
          <Empty icon="archive" title="Nothing archived" text="Archive a task from its editor to hide it without deleting it." />
        ))}
    </Screen>
  )
}
