import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { addMonths, JOB, LOG, parseMonths, scheduleDue } from '@/features/maintenance'
import { goBack, stripMeta } from '@/hooks'
import { blankItem, isDateKey, itemsIn, longDate, peopleOf } from '@/model'
import { cancelReminder } from '@/reminders'
import { ReminderHint } from '@/reminder-hint'
import { useStore } from '@/store'
import { space } from '@/theme'
import { Chip, DateField, ErrorState, Field, FormSheet, Input, LoadingState, Screen, Small, SwitchField } from '@/ui'

// HOME-03 Add or edit a maintenance job. She sets the job and the interval. Nothing is suggested.
export default function MaintenanceEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, people, status, reload, save, remove, notify, profile } = useStore()
  const existing = id ? itemsIn(items, JOB).find((i) => i.id === id) : undefined
  const [name, setName] = useState(existing?.name ?? '')
  const [months, setMonths] = useState(existing?.quantity != null ? String(existing.quantity) : '')
  const [last, setLast] = useState(existing?.date ?? '')
  const [personId, setPersonId] = useState(existing?.personId ?? '')
  const [remind, setRemind] = useState(existing?.fields.remind === 'yes')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const title = existing ? 'Edit job' : 'New job'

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

  const providers = peopleOf(people, 'provider')
  const n = parseMonths(months)
  const next = n !== null && isDateKey(last) ? addMonths(last, n) : ''

  return (
    <>
      <Stack.Screen options={{ title }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter the job.'
          if (n === null) return 'Enter how often in whole months, from 1 to 60.'
          if (!isDateKey(last)) return 'Pick the date it was last done.'
          const base = existing ? stripMeta(existing) : blankItem(JOB)
          const saved = await save(
            'item',
            {
              ...base,
              collection: JOB,
              name: name.trim(),
              quantity: n,
              unit: 'months',
              date: last,
              until: addMonths(last, n),
              personId,
              notes: notes.trim(),
              fields: { ...base.fields, remind: remind ? 'yes' : '' },
            },
            existing?.id,
          )
          const scheduled = await scheduleDue(saved.id, name.trim(), addMonths(last, n), remind, profile.alerts)
          goBack()
          notify(!remind ? 'Job saved' : scheduled ? 'Job saved with a reminder' : 'Job saved without a reminder')
        }}
        onDelete={
          existing &&
          (async () => {
            for (const log of items.filter((i) => i.collection === LOG && i.refId === existing.id)) await remove('item', log.id)
            await remove('item', existing.id)
            await cancelReminder(existing.id)
            router.dismissTo('/life/home/maintenance' as Href)
            notify('Job removed')
          })
        }
        deleteLabel="Remove this job and its history?"
      >
        <Field label="Job">
          <Input value={name} onChangeText={setName} maxLength={80} autoFocus={!existing} placeholder="Name the job" />
        </Field>
        <Field label="How often, in months">
          <Input value={months} onChangeText={setMonths} keyboardType="number-pad" maxLength={2} placeholder="1 to 60" />
        </Field>
        <DateField label="Last done" value={last} onChange={setLast} />
        {next ? <Small>{`Next due ${longDate(next)}`}</Small> : null}
        {providers.length ? (
          <Field label="Who does it" optional>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
              {providers.map((pr) => (
                <Chip key={pr.id} label={pr.name} selected={personId === pr.id} onPress={() => setPersonId(personId === pr.id ? '' : pr.id)} />
              ))}
            </View>
          </Field>
        ) : null}
        <SwitchField label="Remind me" value={remind} onChange={setRemind} detail="A notification at 09:00 on the due date" />
        {remind ? <ReminderHint category="tasks" /> : null}
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
      </FormSheet>
    </>
  )
}
