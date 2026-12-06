import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { goBack } from '@/hooks'
import { isDateKey, todayKey, type PlanKind } from '@/model'
import { ReminderHint } from '@/reminder-hint'
import { useStore } from '@/store'
import { Choices, DateField, Field, FormSheet, Input, Pair, PrivacyNote, TimeField } from '@/ui'

const reminderOptions = ['none', '0', '15', '60', '1440'] as const
const reminderLabels = { none: 'No reminder', '0': 'At start', '15': '15 min before', '60': '1 hour before', '1440': '1 day before' }

export default function PlanSheet() {
  const params = useLocalSearchParams<{ id?: string; day?: string; kind?: string; outfitId?: string }>()
  const { plans, outfits, profile, save, remove, notify } = useStore()
  const plan = plans.find((item) => item.id === params.id)
  const kind: PlanKind =
    plan?.kind ?? (params.kind === 'routine' || params.kind === 'appointment' ? params.kind : 'event')
  const routine = kind === 'routine'
  const [title, setTitle] = useState(plan?.title ?? '')
  const [date, setDate] = useState(plan?.date ?? (params.day && isDateKey(params.day) ? params.day : todayKey()))
  const [time, setTime] = useState(plan?.time ?? (routine ? '20:00' : '09:00'))
  const [end, setEnd] = useState(plan?.end ?? '')
  const [location, setLocation] = useState(plan?.location ?? '')
  const [notes, setNotes] = useState(plan?.notes ?? '')
  const [outfitId, setOutfitId] = useState(plan?.outfitId ?? params.outfitId ?? '')
  const [remind, setRemind] = useState<(typeof reminderOptions)[number]>(
    plan?.remind === null || plan?.remind === undefined ? 'none' : (String(plan.remind) as (typeof reminderOptions)[number]),
  )
  const looks = outfits.filter((o) => !o.archived)

  return (
    <>
      <Stack.Screen options={{ title: `${plan ? 'Edit' : 'New'} ${kind}` }} />
      <FormSheet
        submit={`Save ${kind}`}
        onSubmit={async () => {
          const name = title.trim()
          if (!name) return 'Enter a title.'
          if (!isDateKey(date)) return 'Choose a date.'
          if (end && end <= time) return 'End time must be after the start time.'
          await save(
            'plan',
            {
              title: name,
              date,
              time,
              end,
              location: location.trim(),
              kind,
              notes: notes.trim(),
              outfitId: outfits.some((o) => o.id === outfitId) ? outfitId : '',
              remind: remind === 'none' || routine ? null : Number(remind),
            },
            plan?.id,
          )
          goBack()
          notify('Saved to your calendar')
        }}
        onDelete={
          plan &&
          (async () => {
            await remove('plan', plan.id)
            goBack()
            notify('Removed from your calendar')
          })
        }
      >
        <Field label="Title">
          <Input
            value={title}
            onChangeText={setTitle}
            placeholder={routine ? 'Evening skincare' : kind === 'appointment' ? 'Braids at the salon' : 'Dinner with friends'}
            maxLength={100}
            autoFocus={!plan}
            returnKeyType="next"
          />
        </Field>
        <DateField label="Date" value={date} onChange={setDate} />
        <Pair>
          <TimeField label="Starts" value={time} onChange={(v) => setTime(v || time)} />
          <TimeField label="Ends" value={end} onChange={setEnd} optional />
        </Pair>
        {!routine && (
          <Field label="Location" optional>
            <Input value={location} onChangeText={setLocation} maxLength={120} />
          </Field>
        )}
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={1000} multiline />
        </Field>
        {!routine && (
          <>
            <Choices label="Reminder" options={reminderOptions} labels={reminderLabels} value={remind} onChange={setRemind} />
            {remind !== 'none' && <ReminderHint category="events" />}
          </>
        )}
        {profile.spaces.wardrobe && looks.length > 0 && !routine && (
          <Choices
            label="Outfit for this"
            optional
            options={['', ...looks.map((o) => o.id)] as string[]}
            labels={Object.fromEntries([['', 'None'], ...looks.map((o) => [o.id, o.name])])}
            value={outfitId}
            onChange={setOutfitId}
          />
        )}
        <PrivacyNote>{`Only you can see this ${kind}.`}</PrivacyNote>
      </FormSheet>
    </>
  )
}
