import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { goBack } from '@/hooks'
import { addDays, isDateKey, isRepeat, priorities, repeats, todayKey, type Priority, type Repeat } from '@/model'
import { ReminderHint } from '@/reminder-hint'
import { repeatLabels } from '@/parts'
import { errorText, useStore } from '@/store'
import { space } from '@/theme'
import { Action, Choices, DateField, Field, FormError, FormSheet, Input, PrivacyNote, TimeField } from '@/ui'

const priorityLabels = { low: 'Low', normal: 'Normal', high: 'High' }

export default function TaskSheet() {
  const params = useLocalSearchParams<{ id?: string; due?: string; repeat?: string }>()
  const { tasks, save, remove, notify } = useStore()
  const task = tasks.find((item) => item.id === params.id)
  const [title, setTitle] = useState(task?.title ?? '')
  const [due, setDue] = useState(task?.due ?? (params.due && isDateKey(params.due) ? params.due : ''))
  const [repeat, setRepeat] = useState<Repeat>(task?.repeat ?? (isRepeat(params.repeat) ? params.repeat : 'none'))
  const [priority, setPriority] = useState<Priority>(task?.priority ?? 'normal')
  const [remind, setRemind] = useState(task?.remind ?? '')
  const [notes, setNotes] = useState(task?.notes ?? '')
  const [actionError, setActionError] = useState('')

  function fields() {
    return { title: title.trim(), due, repeat, priority, remind, notes: notes.trim() }
  }

  async function quick(change: Partial<NonNullable<typeof task>>, message: string) {
    if (!task) return
    setActionError('')
    const { id, revision: _r, createdAt: _c, updatedAt: _u, ...data } = task
    try {
      await save('task', { ...data, ...change }, id)
      goBack()
      notify(message)
    } catch (cause) {
      setActionError(errorText(cause))
    }
  }

  return (
    <>
      <Stack.Screen options={{ title: task ? 'Edit task' : repeat === 'none' ? 'New task' : 'New habit' }} />
      <FormSheet
        submit={repeat === 'none' ? 'Save task' : 'Save habit'}
        onSubmit={async () => {
          const f = fields()
          if (!f.title) return 'Enter a task name.'
          if (f.due && !isDateKey(f.due)) return 'Choose a valid due date.'
          if (f.remind && repeat === 'none' && !f.due) return 'Add a due date so the reminder knows which day to notify you.'
          await save(
            'task',
            {
              ...f,
              done: task?.done ?? false,
              doneDates: task?.doneDates ?? [],
              archived: task?.archived ?? false,
            },
            task?.id,
          )
          goBack()
          notify(repeat === 'none' ? 'Task saved' : 'Habit saved')
        }}
        onDelete={
          task &&
          (async () => {
            await remove('task', task.id)
            goBack()
            notify('Task deleted')
          })
        }
        deleteLabel="Delete this task and its history?"
        extra={
          task ? (
            <View style={{ gap: space.s }}>
              <FormError message={actionError} />
              {task.repeat === 'none' && (
                <Action secondary icon="check" onPress={() => void quick({ done: !task.done }, task.done ? 'Marked not done' : 'Marked complete')}>
                  {task.done ? 'Mark not done' : 'Mark complete'}
                </Action>
              )}
              {task.repeat === 'none' && !task.done && (
                <Action secondary icon="clock" onPress={() => void quick({ due: addDays(task.due && task.due > todayKey() ? task.due : todayKey(), 1) }, 'Snoozed to the next day')}>
                  Snooze one day
                </Action>
              )}
              <Action secondary icon="archive" onPress={() => void quick({ archived: !task.archived }, task.archived ? 'Task restored' : 'Task archived')}>
                {task.archived ? 'Restore from archive' : 'Archive'}
              </Action>
            </View>
          ) : null
        }
      >
        <Field label="Task">
          <Input value={title} onChangeText={setTitle} placeholder="What do you need to do?" maxLength={100} autoFocus={!task} />
        </Field>
        <Choices label="Repeats" options={repeats} labels={repeatLabels} value={repeat} onChange={setRepeat} />
        <DateField label={repeat === 'none' ? 'Due date' : 'Starts on'} value={due} onChange={setDue} optional />
        <Choices label="Priority" options={priorities} labels={priorityLabels} value={priority} onChange={setPriority} />
        <TimeField label="Reminder time" value={remind} onChange={setRemind} optional />
        {remind ? <ReminderHint category="tasks" /> : null}
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={1000} multiline />
        </Field>
        <PrivacyNote>Only you can see your tasks.</PrivacyNote>
      </FormSheet>
    </>
  )
}
