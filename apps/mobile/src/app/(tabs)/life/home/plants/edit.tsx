import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { addDays, blankItem, isDateKey, itemsIn, longDate, readDate, todayKey, type Profile } from '@/model'
import { goBack, stripMeta } from '@/hooks'
import { discardPhoto, keepFile } from '@/media'
import { PhotoField } from '@/photo-field'
import { ReminderHint } from '@/reminder-hint'
import { cancelReminder, syncReminder } from '@/reminders'
import { useStore } from '@/store'
import { DateField, ErrorState, Field, FormSheet, Input, LoadingState, Screen, Small, SwitchField } from '@/ui'

// HOME-13 Plant watering reminders. She types the watering interval herself. Nothing is suggested or identified.
export default function PlantForm() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, status, save, remove, notify, profile, reload } = useStore()
  const existing = itemsIn(items, 'plant').find((i) => i.id === id)
  const [name, setName] = useState(existing?.name ?? '')
  const [place, setPlace] = useState(existing?.fields.place ?? '')
  const [every, setEvery] = useState(existing?.quantity ? String(existing.quantity) : '')
  const [lastWatered, setLastWatered] = useState(existing?.date || todayKey())
  const [photo, setPhoto] = useState(existing?.photo ?? '')
  const [remind, setRemind] = useState(existing ? existing.done : true)
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const title = existing ? 'Edit plant' : 'Add plant'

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
  const next = isDateKey(lastWatered) && days >= 1 && days <= 60 ? addDays(lastWatered, days) : ''

  return (
    <>
      <Stack.Screen options={{ title }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter a name for this plant.'
          if (days < 1 || days > 60) return 'Enter how many days between waterings, as a whole number from 1 to 60.'
          if (!isDateKey(lastWatered)) return 'Enter the date you last watered it.'
          const base = existing ? stripMeta(existing) : blankItem('plant')
          const kept = photo && photo !== existing?.photo ? keepFile(photo, existing?.id ?? 'plant', 'items') : photo
          const until = addDays(lastWatered, days)
          const item = await save(
            'item',
            { ...base, name: name.trim(), fields: { ...base.fields, place: place.trim() }, quantity: days, unit: 'days', date: lastWatered, until, photo: kept, done: remind, notes: notes.trim() },
            existing?.id,
          )
          if (existing?.photo && existing.photo !== kept) discardPhoto(existing.photo)
          const scheduled = await scheduleWatering(item.id, name.trim(), remind ? until : '', profile.alerts)
          goBack()
          notify(!remind ? 'Plant saved' : scheduled ? 'Plant saved with a reminder' : 'Plant saved without a reminder')
        }}
        onDelete={
          existing &&
          (async () => {
            await cancelReminder(existing.id)
            await remove('item', existing.id)
            if (existing.photo) discardPhoto(existing.photo)
            goBack()
            notify('Plant removed')
          })
        }
        deleteLabel="Remove this plant?"
      >
        <Field label="Name">
          <Input value={name} onChangeText={setName} maxLength={80} placeholder="Name you use for it" accessibilityLabel="Plant name" />
        </Field>
        <Field label="Where it lives" optional>
          <Input value={place} onChangeText={setPlace} maxLength={80} placeholder="Kitchen window, balcony" accessibilityLabel="Where it lives" />
        </Field>
        <Field label="Water every (days)">
          <Input value={every} onChangeText={setEvery} keyboardType="number-pad" maxLength={2} placeholder="1 to 60" accessibilityLabel="Water every how many days" />
        </Field>
        <Small>You choose how often. Nothing here suggests a schedule.</Small>
        <DateField label="Last watered" value={lastWatered} onChange={setLastWatered} />
        <PhotoField label="Photo" value={photo} onChange={setPhoto} />
        <SwitchField label="Remind me" value={remind} onChange={setRemind} detail="A notification at 09:00 on the watering day" />
        <ReminderHint category="tasks" />
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline accessibilityLabel="Notes" />
        </Field>
        {next ? <Small>{`Next watering: ${longDate(next)}`}</Small> : null}
      </FormSheet>
    </>
  )
}

// One local notification at 09:00 on the next watering day. An empty day cancels it. Nothing is sent to a server.
// Returns false when no reminder is scheduled (off, no permission, or the time has already passed).
export async function scheduleWatering(id: string, name: string, until: string, alerts: Profile['alerts']) {
  if (!until) {
    await cancelReminder(id)
    return false
  }
  const when = readDate(until)
  when.setHours(9, 0, 0, 0)
  return syncReminder(
    id,
    { title: 'Time to water', body: name ? `${name} is due for water today` : 'A plant is due for water today', when: { at: when }, category: 'tasks' },
    alerts,
  ).catch(() => false)
}
