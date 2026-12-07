import DateTimePicker from '@react-native-community/datetimepicker'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Alert, Platform, Pressable, Text, View } from 'react-native'
import { goBack } from '@/hooks'
import { Icon, type IconName } from '@/icons'
import { ChoiceChip, CircleButton, splitTime } from '@/kit'
import {
  addDays,
  dateKey,
  dateLabel,
  isDateKey,
  isRepeat,
  isTaskCategory,
  readDate,
  readTime,
  repeats,
  taskCategories,
  taskCategoryLabels,
  timeKey,
  todayKey,
  type Priority,
  type Repeat,
  type TaskCategory,
} from '@/model'
import { repeatLabels } from '@/parts'
import { ReminderHint } from '@/reminder-hint'
import { errorText, useStore } from '@/store'
import { radius, space, type, usePalette } from '@/theme'
import { Action, Choices, DateField, Field, FieldLabel, FormError, FormSheet, Input, TimeField } from '@/ui'

// Medium is stored as `normal`, so existing tasks keep their priority.
const priorityChoices: { value: Priority; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'normal', label: 'Medium' },
  { value: 'high', label: 'High' },
]

export const categoryIcons: Record<TaskCategory, IconName> = {
  personal: 'user',
  work: 'tasks',
  home: 'home',
  style: 'shirt',
  beauty: 'sparkle',
  health: 'heart',
  money: 'tag',
  family: 'people',
}

// T03 Create task: a focused full-screen form. Only the title is required.
export default function TaskForm() {
  const p = usePalette()
  const params = useLocalSearchParams<{ id?: string; due?: string; repeat?: string; category?: string }>()
  const { tasks, save, remove, notify } = useStore()
  const task = tasks.find((item) => item.id === params.id)
  const initial = {
    title: task?.title ?? '',
    category: task?.category ?? (isTaskCategory(params.category) ? params.category : ''),
    due: task?.due ?? (params.due && isDateKey(params.due) ? params.due : ''),
    time: task?.time ?? '',
    priority: task?.priority ?? ('normal' as Priority),
    notes: task?.notes ?? '',
    repeat: task?.repeat ?? (isRepeat(params.repeat) ? params.repeat : ('none' as Repeat)),
    remind: task?.remind ?? '',
  }
  const [title, setTitle] = useState(initial.title)
  const [category, setCategory] = useState<TaskCategory | ''>(initial.category)
  const [due, setDue] = useState(initial.due)
  const [time, setTime] = useState(initial.time)
  const [priority, setPriority] = useState<Priority>(initial.priority)
  const [notes, setNotes] = useState(initial.notes)
  const [repeat, setRepeat] = useState<Repeat>(initial.repeat)
  const [remind, setRemind] = useState(initial.remind)
  const [picking, setPicking] = useState(false)
  const [showRepeat, setShowRepeat] = useState(initial.repeat !== 'none' || !!initial.remind)
  const [showMore, setShowMore] = useState(false)
  const [actionError, setActionError] = useState('')

  const dirty =
    title !== initial.title ||
    category !== initial.category ||
    due !== initial.due ||
    time !== initial.time ||
    priority !== initial.priority ||
    notes !== initial.notes ||
    repeat !== initial.repeat ||
    remind !== initial.remind

  function close() {
    if (!dirty) return goBack()
    Alert.alert('Discard this task?', 'Your changes haven’t been saved.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: goBack },
    ])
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
      <Stack.Screen options={{ headerShown: false }} />
      <FormSheet
        fullScreen
        submit={task ? 'Save changes' : 'Create task'}
        onSubmit={async () => {
          const name = title.trim()
          if (!name) return 'Add a task title.'
          if (due && !isDateKey(due)) return 'Choose a valid date.'
          if (time && !due) return 'Pick a date for this time, or clear the time.'
          if (remind && repeat === 'none' && !due) return 'Add a date so the reminder knows which day to notify you.'
          await save(
            'task',
            {
              title: name,
              category,
              due,
              time,
              priority,
              notes: notes.trim(),
              repeat,
              remind,
              done: task?.done ?? false,
              doneDates: task?.doneDates ?? [],
              archived: task?.archived ?? false,
            },
            task?.id,
          )
          goBack()
          notify(task ? 'Task saved' : 'Task created')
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
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, marginBottom: space.s }}>
          <CircleButton icon="x" label="Close" onPress={close} />
          <View>
            <Text accessibilityRole="header" style={[type.section, { color: p.ink, fontWeight: '500' }]}>
              {task ? 'Edit task' : 'New task'}
            </Text>
            <Text style={[type.small, { color: p.muted }]}>Make a plan</Text>
          </View>
        </View>

        <Field label="Task title">
          <Input value={title} onChangeText={setTitle} maxLength={100} autoFocus={!task} returnKeyType="done" />
        </Field>

        <View style={{ gap: 6 }}>
          <FieldLabel label="Category" optional />
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: picking }}
            accessibilityLabel={`Category, ${category ? taskCategoryLabels[category] : 'none'}`}
            onPress={() => setPicking((v) => !v)}
            style={({ pressed }) => [field(p), pressed && { backgroundColor: p.fill }]}
          >
            {category ? <Icon name={categoryIcons[category]} size={20} color={p.accent} /> : null}
            <Text style={[type.body, { flex: 1, color: category ? p.ink : p.muted }]}>
              {category ? taskCategoryLabels[category] : 'Choose a category'}
            </Text>
            <Icon name={picking ? 'chevronUp' : 'chevronDown'} size={18} color={p.muted} />
          </Pressable>
          {picking ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s, paddingTop: space.xs }}>
              {taskCategories.map((c) => (
                <ChoiceChip
                  key={c}
                  label={taskCategoryLabels[c]}
                  selected={category === c}
                  onPress={() => {
                    setCategory(category === c ? '' : c)
                    setPicking(false)
                  }}
                />
              ))}
            </View>
          ) : null}
        </View>

        {Platform.OS === 'web' ? (
          <View style={{ flexDirection: 'row', gap: space.m }}>
            <DateField label="Date" value={due} onChange={setDue} optional />
            <TimeField label="Time" value={time} onChange={setTime} optional />
          </View>
        ) : (
          <View style={{ gap: 6 }}>
            <FieldLabel label="Schedule" optional />
            <View style={{ gap: space.s }}>
              <SchedulePill
                icon="calendar"
                mode="date"
                value={due}
                text={due ? dateLabel(due, { day: 'numeric', month: 'short' }) : 'Add date'}
                onStart={() => setDue(todayKey())}
                onChange={(d) => setDue(dateKey(d))}
                onClear={() => {
                  setDue('')
                  setTime('')
                }}
              />
              <SchedulePill
                icon="clock"
                mode="time"
                value={time}
                text={time ? splitTime(time).join(' ') : 'Add time'}
                onStart={() => {
                  if (!due) setDue(todayKey())
                  setTime('09:00')
                }}
                onChange={(d) => setTime(timeKey(d))}
                onClear={() => setTime('')}
              />
            </View>
          </View>
        )}

        <View style={{ gap: 6 }} accessibilityRole="radiogroup" accessibilityLabel="Priority">
          <FieldLabel label="Priority" />
          <View style={{ flexDirection: 'row', gap: space.s }}>
            {priorityChoices.map((o) => (
              <ChoiceChip key={o.value} label={o.label} selected={priority === o.value} onPress={() => setPriority(o.value)} grow />
            ))}
          </View>
        </View>

        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={1000} multiline style={{ minHeight: 96 }} />
        </Field>

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: showRepeat }}
          onPress={() => setShowRepeat((v) => !v)}
          style={({ pressed }) => [field(p), pressed && { backgroundColor: p.fill }]}
        >
          <Icon name="repeat" size={20} color={p.accent} />
          <Text style={[type.body, { flex: 1, color: p.ink, fontWeight: '500' }]}>Repeat and reminders</Text>
          <Icon name={showRepeat ? 'chevronDown' : 'right'} size={18} color={p.muted} />
        </Pressable>
        {showRepeat ? (
          <View style={{ gap: space.l }}>
            <Choices label="Repeats" options={repeats} labels={repeatLabels} value={repeat} onChange={setRepeat} />
            <TimeField label="Reminder time" value={remind} onChange={setRemind} optional />
            {remind ? <ReminderHint category="tasks" /> : null}
          </View>
        ) : null}

        {task ? (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: showMore }}
              onPress={() => setShowMore((v) => !v)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, alignSelf: 'flex-start' }}
            >
              <Text style={{ color: p.accent, fontSize: 15, fontWeight: '600' }}>More options</Text>
              <Icon name={showMore ? 'chevronUp' : 'chevronDown'} size={16} color={p.accent} />
            </Pressable>
            {showMore ? (
              <View style={{ gap: space.s }}>
                <FormError message={actionError} />
                {task.repeat === 'none' && (
                  <Action secondary icon="check" onPress={() => void quick({ done: !task.done }, task.done ? 'Marked not done' : 'Marked complete')}>
                    {task.done ? 'Mark not done' : 'Mark complete'}
                  </Action>
                )}
                {task.repeat === 'none' && !task.done && (
                  <Action
                    secondary
                    icon="clock"
                    onPress={() => void quick({ due: addDays(task.due && task.due > todayKey() ? task.due : todayKey(), 1) }, 'Moved to the next day')}
                  >
                    Move to tomorrow
                  </Action>
                )}
                <Action secondary icon="archive" onPress={() => void quick({ archived: !task.archived }, task.archived ? 'Task restored' : 'Task archived')}>
                  {task.archived ? 'Restore from archive' : 'Archive'}
                </Action>
              </View>
            ) : null}
          </>
        ) : null}
      </FormSheet>
    </>
  )
}

function field(p: ReturnType<typeof usePalette>) {
  return {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: space.m,
    minHeight: 56,
    paddingHorizontal: space.l,
    borderRadius: radius.field,
    backgroundColor: p.surface,
  }
}

// A white schedule field. Empty: a tap fills a sensible default. Set: the native compact picker edits it.
function SchedulePill({
  icon,
  mode,
  value,
  text,
  onStart,
  onChange,
  onClear,
}: {
  icon: IconName
  mode: 'date' | 'time'
  value: string
  text: string
  onStart: () => void
  onChange: (d: Date) => void
  onClear: () => void
}) {
  const p = usePalette()
  if (!value)
    return (
      <Pressable
        accessibilityRole="button"
        onPress={onStart}
        style={({ pressed }) => [field(p), pressed && { backgroundColor: p.fill }]}
      >
        <Icon name={icon} size={20} color={p.accent} />
        <Text style={[type.body, { color: p.muted }]}>{text}</Text>
      </Pressable>
    )
  return (
    <View style={[field(p), { paddingRight: 4, gap: space.s }]}>
      <Icon name={icon} size={20} color={p.accent} />
      <View style={{ flex: 1, alignItems: 'flex-start' }}>
        <DateTimePicker
          value={mode === 'date' ? readDate(value) : readTime(value)}
          mode={mode}
          display="compact"
          accentColor={p.accent}
          onChange={(_, d) => d && onChange(d)}
        />
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Clear ${mode}`} onPress={onClear} hitSlop={6} style={{ width: 36, height: 44, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="x" size={16} color={p.muted} />
      </Pressable>
    </View>
  )
}
