import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { useState } from 'react'
import { goBack, stripMeta } from '@/hooks'
import { blankItem, isDateKey, itemsIn, longDate, peopleOf, todayKey } from '@/model'
import { cancelReminder } from '@/reminders'
import { ReminderHint } from '@/reminder-hint'
import { useStore } from '@/store'
import { Action, Chip, DateField, EmptyLine, ErrorState, Field, FormSheet, Input, LoadingState, Screen, Small, SwitchField } from '@/ui'
import { paces, nextDate, scheduleCheckin } from '@/features/checkins'
import { View } from 'react-native'
import { space } from '@/theme'

// SOCIAL-04 check-in editor. One check-in per friend, pace chosen by her.
// The reminder text never contains the private note. No streaks or missed counts are kept.
export default function CheckinForm() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, people, status, reload, save, remove, notify, profile } = useStore()
  const all = itemsIn(items, 'checkin')
  const existing = all.find((c) => c.id === id)
  const friends = peopleOf(people, 'friend')
  const [personId, setPersonId] = useState(existing?.personId ?? '')
  const [days, setDays] = useState<number>(existing?.quantity ?? 14)
  const [last, setLast] = useState(existing?.date || todayKey())
  const [remind, setRemind] = useState(existing ? existing.done : true)
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const title = existing ? 'Edit check-in' : 'New check-in'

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
        <LoadingState rows={2} />
      </Screen>
    )
  if (!friends.length)
    return (
      <Screen>
        <Stack.Screen options={{ title }} />
        <EmptyLine>Save a friend in People first, then come back to set a check-in.</EmptyLine>
        <Action secondary onPress={() => router.push('/life/people' as Href)}>
          Go to People
        </Action>
      </Screen>
    )

  function pick(pid: string) {
    const other = all.find((c) => c.personId === pid && c.id !== existing?.id)
    if (other) {
      router.replace(`/life/people/checkins/edit?id=${other.id}` as Href)
      return
    }
    setPersonId(pid)
  }

  const next = isDateKey(last) ? nextDate(last, days) : ''
  return (
    <>
      <Stack.Screen options={{ title }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          const friend = friends.find((f) => f.id === personId)
          if (!friend) return 'Choose a friend.'
          if (!isDateKey(last)) return 'Pick the date you last checked in.'
          const until = nextDate(last, days)
          const saved = await save(
            'item',
            { ...(existing ? stripMeta(existing) : blankItem('checkin')), name: friend.name, personId, quantity: days, unit: 'days', date: last, until, done: remind, notes: notes.trim() },
            existing?.id,
          )
          const scheduled = await scheduleCheckin(saved.id, until, remind, friend.name, profile.alerts)
          goBack()
          notify(!remind ? 'Check-in saved' : scheduled ? 'Check-in saved with a reminder' : 'Check-in saved without a reminder')
        }}
        onDelete={
          existing &&
          (async () => {
            await cancelReminder(existing.id)
            await remove('item', existing.id)
            goBack()
            notify('Check-in removed')
          })
        }
        deleteLabel="Remove this check-in?"
      >
        <Field label="Who">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
            {friends.map((f) => (
              <Chip key={f.id} label={f.name || 'Friend'} selected={personId === f.id} onPress={() => pick(f.id)} />
            ))}
          </View>
        </Field>
        <Field label="How often">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
            {paces.map((p) => (
              <Chip key={p.days} label={p.label} selected={days === p.days} onPress={() => setDays(p.days)} />
            ))}
          </View>
        </Field>
        <DateField label="Last check-in" value={last} onChange={setLast} />
        {next ? <Small>{`Next check-in ${longDate(next)}`}</Small> : null}
        <SwitchField label="Remind me" value={remind} onChange={setRemind} detail="A notification at 09:00 on this phone" />
        <ReminderHint category="tasks" />
        <Field label="What to ask" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
        <Small>Your note stays private and is never put in the reminder. Nothing is sent to your friend.</Small>
      </FormSheet>
    </>
  )
}
