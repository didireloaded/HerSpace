import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { StatusChip } from '@/kit'
import { addDays, blankItem, isDateKey, itemsIn, longDate, todayKey } from '@/model'
import { goBack, stripMeta } from '@/hooks'
import { QUICK_INTERVALS, roomsUsed, scheduleChore } from '@/features/cleaning'
import { ReminderHint } from '@/reminder-hint'
import { cancelReminder } from '@/reminders'
import { useStore } from '@/store'
import { space } from '@/theme'
import { DateField, ErrorState, Field, FormSheet, Input, LoadingState, Screen, Small, SwitchField } from '@/ui'

// HOME-01 Room-by-room cleaning schedules. She types each chore, room and interval herself. Nothing is suggested.
export default function ChoreForm() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, status, save, remove, notify, profile, reload } = useStore()
  const chores = itemsIn(items, 'chore')
  const existing = chores.find((i) => i.id === id)
  const [name, setName] = useState(existing?.name ?? '')
  const [room, setRoom] = useState(existing?.fields.room ?? '')
  const [every, setEvery] = useState(existing?.quantity ? String(existing.quantity) : '')
  const [lastDone, setLastDone] = useState(existing?.date || todayKey())
  const [remind, setRemind] = useState(existing?.fields.remind === 'yes')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const title = existing ? 'Edit chore' : 'Add chore'

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const days = /^\d+$/.test(every.trim()) ? Number(every.trim()) : 0
  const next = isDateKey(lastDone) && days >= 1 && days <= 365 ? addDays(lastDone, days) : ''
  const rooms = roomsUsed(chores)

  return (
    <>
      <Stack.Screen options={{ title }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter what needs doing.'
          if (days < 1 || days > 365) return 'Enter how many days between each one, as a whole number from 1 to 365.'
          if (!isDateKey(lastDone)) return 'Enter the date you last did it.'
          const base = existing ? stripMeta(existing) : blankItem('chore')
          const until = addDays(lastDone, days)
          const item = await save(
            'item',
            {
              ...base,
              name: name.trim(),
              fields: { ...base.fields, room: room.trim(), remind: remind ? 'yes' : '' },
              quantity: days,
              unit: 'days',
              date: lastDone,
              until,
              notes: notes.trim(),
            },
            existing?.id,
          )
          const scheduled = await scheduleChore(item.id, name.trim(), remind ? until : '', profile.alerts)
          goBack()
          notify(!remind ? 'Chore saved' : scheduled ? 'Chore saved with a reminder' : 'Chore saved without a reminder')
        }}
        onDelete={
          existing &&
          (async () => {
            await cancelReminder(existing.id)
            await remove('item', existing.id)
            goBack()
            notify('Chore removed')
          })
        }
        deleteLabel="Remove this chore?"
      >
        <Field label="What">
          <Input value={name} onChangeText={setName} maxLength={80} placeholder="Wipe the hob" accessibilityLabel="Chore" />
        </Field>
        <Field label="Room" optional>
          <Input value={room} onChangeText={setRoom} maxLength={60} placeholder="Kitchen" accessibilityLabel="Room" />
        </Field>
        {rooms.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
            {rooms.map((r) => (
              <StatusChip key={r} label={r} selected={room.trim().toLowerCase() === r.toLowerCase()} onPress={() => setRoom(r)} />
            ))}
          </View>
        ) : null}
        <Field label="Repeat every (days)">
          <Input value={every} onChangeText={setEvery} keyboardType="number-pad" maxLength={3} placeholder="1 to 365" accessibilityLabel="Repeat every how many days" />
        </Field>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
          {QUICK_INTERVALS.map((q) => (
            <StatusChip key={q.label} label={q.label} selected={days === q.days} onPress={() => setEvery(String(q.days))} />
          ))}
        </View>
        <Small>You choose how often. Nothing here suggests a schedule.</Small>
        <DateField label="Last done" value={lastDone} onChange={setLastDone} />
        <SwitchField label="Remind me" value={remind} onChange={setRemind} detail="A notification at 09:00 on the next date" />
        <ReminderHint category="tasks" />
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline accessibilityLabel="Notes" />
        </Field>
        {next ? <Small>{`Next date: ${longDate(next)}`}</Small> : null}
      </FormSheet>
    </>
  )
}
