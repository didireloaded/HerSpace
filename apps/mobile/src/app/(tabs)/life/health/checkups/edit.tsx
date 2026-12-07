import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { addMonths, CHECKUP, checkupKinds, kindOf, parseMonths, scheduleCheckup, type CheckupKind } from '@/features/checkups'
import { goBack, stripMeta } from '@/hooks'
import { isDateKey, itemsIn, longDate } from '@/model'
import { cancelReminder } from '@/reminders'
import { ReminderHint } from '@/reminder-hint'
import { useStore } from '@/store'
import { blankItem } from '@/model'
import { Choices, DateField, ErrorState, Field, FormSheet, Input, LoadingState, Screen, Small, SwitchField } from '@/ui'

// HEALTH-07 and HEALTH-08 Check-up form. The interval is typed by her. The reminder text never says what it is about. No notes, results or advice.
export default function CheckupForm() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, status, save, remove, notify, profile, reload } = useStore()
  const existing = id ? itemsIn(items, CHECKUP).find((c) => c.id === id) : undefined
  const [kind, setKind] = useState<CheckupKind>(existing ? kindOf(existing) : 'Dental')
  const [name, setName] = useState(existing?.name ?? '')
  const [months, setMonths] = useState(existing?.quantity ? String(existing.quantity) : '')
  const [last, setLast] = useState(existing?.date ?? '')
  const [until, setUntil] = useState(existing?.until ?? '')
  const [edited, setEdited] = useState(Boolean(existing))
  const [remind, setRemind] = useState(existing?.fields.remind === 'yes')

  const title = { title: existing ? 'Edit check-up' : 'Add check-up' }
  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={title} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={title} />
        <LoadingState rows={3} />
      </Screen>
    )

  function suggestNext(nextMonths: string, nextLast: string) {
    const n = parseMonths(nextMonths)
    if (!edited && n !== null && isDateKey(nextLast)) setUntil(addMonths(nextLast, n))
  }

  return (
    <>
      <Stack.Screen options={title} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter a name for this check-up.'
          const n = parseMonths(months)
          if (n === null) return 'Enter how often in months, as a whole number from 1 to 60.'
          if (last && !isDateKey(last)) return 'Enter the last visit as a date.'
          if (until && !isDateKey(until)) return 'Enter the next date as a date.'
          const saved = await save(
            'item',
            {
              ...(existing ? stripMeta(existing) : blankItem(CHECKUP)),
              name: name.trim(),
              status: kind,
              quantity: n,
              unit: 'months',
              date: last,
              until,
              fields: { ...(existing?.fields ?? {}), remind: remind ? 'yes' : '' },
            },
            existing?.id,
          )
          const scheduled = await scheduleCheckup(saved.id, remind, until, profile.alerts)
          goBack()
          notify(!remind ? 'Check-up saved' : scheduled ? 'Check-up saved with a reminder' : 'Check-up saved without a reminder')
        }}
        onDelete={
          existing &&
          (async () => {
            await cancelReminder(existing.id)
            await remove('item', existing.id)
            goBack()
            notify('Check-up removed')
          })
        }
        deleteLabel="Remove this check-up?"
      >
        <Small>Only dates and how often you go are kept here. Do not add notes or results.</Small>
        <Choices label="Kind" options={checkupKinds} value={kind} onChange={setKind} />
        <Field label="Name">
          <Input value={name} onChangeText={setName} maxLength={60} accessibilityLabel="Name" />
        </Field>
        <Field label="How often, in months">
          <Input
            value={months}
            onChangeText={(t) => {
              setMonths(t)
              suggestNext(t, last)
            }}
            keyboardType="number-pad"
            maxLength={2}
            accessibilityLabel="How often in months"
          />
        </Field>
        <DateField
          label="Last visit"
          value={last}
          optional
          onChange={(v) => {
            setLast(v)
            suggestNext(months, v)
          }}
        />
        <DateField
          label="Next date"
          value={until}
          optional
          onChange={(v) => {
            setUntil(v)
            setEdited(true)
          }}
        />
        {!edited ? <Small>The next date is worked out from the last visit and the months you typed. You can change it.</Small> : null}
        <SwitchField label="Remind me" value={remind} onChange={setRemind} detail="At 09:00 on the next date, on this phone" />
        <Small>The notification only says “Health reminder”, so nothing private shows on the lock screen.</Small>
        <ReminderHint category="tasks" />
        {isDateKey(until) ? <Small>{`Next: ${longDate(until)}`}</Small> : null}
      </FormSheet>
    </>
  )
}
