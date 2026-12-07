import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { campaignCollection, deliverableCollection } from '@/features/campaigns'
import { goBack, stripMeta } from '@/hooks'
import { addDays, blankItem, isDateKey, longDate, readDate } from '@/model'
import { cancelReminder, syncReminder } from '@/reminders'
import { ReminderHint } from '@/reminder-hint'
import { useStore } from '@/store'
import { DateField, ErrorState, Field, FormSheet, Input, LoadingState, NotFoundState, Screen, Small, SwitchField } from '@/ui'

// CONTENT-09 Deliverable editor. The date is what you type. The optional reminder is a local notification at 09:00 the day before. Nothing is sent.
export default function DeliverableForm() {
  const { id, campaign } = useLocalSearchParams<{ id?: string; campaign?: string }>()
  const { items, status, reload, save, remove, notify, profile } = useStore()
  const existing = items.find((i) => i.id === id && i.collection === deliverableCollection)
  const parent = existing?.refId || campaign || ''
  const [name, setName] = useState(existing?.name ?? '')
  const [date, setDate] = useState(existing?.date ?? '')
  const [done, setDone] = useState(existing?.done ?? false)
  const [remind, setRemind] = useState(existing?.fields.remind === 'yes')
  const [notes, setNotes] = useState(existing?.notes ?? '')

  const title = existing ? 'Edit deliverable' : 'New deliverable'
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
  if (!items.some((i) => i.id === parent && i.collection === campaignCollection))
    return (
      <Screen>
        <Stack.Screen options={{ title }} />
        <NotFoundState what="collaboration" onBack={goBack} />
      </Screen>
    )

  return (
    <>
      <Stack.Screen options={{ title }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter what is due.'
          if (!isDateKey(date)) return 'Pick the date it is due.'
          const saved = await save(
            'item',
            {
              ...(existing ? stripMeta(existing) : blankItem(deliverableCollection)),
              name: name.trim(),
              refId: parent,
              date,
              done,
              notes: notes.trim(),
              fields: { ...(existing?.fields ?? {}), remind: remind ? 'yes' : '' },
            },
            existing?.id,
          )
          let scheduled = false
          if (remind && !done) {
            const when = readDate(addDays(date, -1))
            when.setHours(9, 0, 0, 0)
            scheduled = await syncReminder(
              saved.id,
              {
                title: 'Deliverable due tomorrow',
                body: `${name.trim()} is due on ${longDate(date)}`,
                when: { at: when },
                category: 'tasks',
              },
              profile.alerts,
            ).catch(() => false)
          } else {
            await cancelReminder(saved.id)
          }
          goBack()
          notify(remind && !done ? (scheduled ? 'Deliverable saved with a reminder' : 'Deliverable saved without a reminder') : 'Deliverable saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await cancelReminder(existing.id)
            await remove('item', existing.id)
            goBack()
            notify('Deliverable removed')
          })
        }
        deleteLabel="Remove this deliverable?"
      >
        <Field label="What is due">
          <Input value={name} onChangeText={setName} maxLength={120} autoFocus={!existing} placeholder="Two Instagram stories" />
        </Field>
        <DateField label="Due date" value={date} onChange={setDate} />
        <SwitchField label="Done" value={done} onChange={setDone} />
        <SwitchField label="Remind me the day before" value={remind} onChange={setRemind} detail="A notification at 09:00 on this phone" />
        <ReminderHint category="tasks" />
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
        <Small>This is only a reminder for you. Nothing is sent to the brand.</Small>
      </FormSheet>
    </>
  )
}
