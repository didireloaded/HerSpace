import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { goBack } from '@/hooks'
import { isDateKey, todayKey, type Treatment } from '@/model'
import { SpaceOff } from '@/space-off'
import { useStore } from '@/store'
import { DateField, Field, FormSheet, Input, LoadingState, NotFoundState, Screen, Small } from '@/ui'

// Create and edit a treatment you had. Future dates are refused: bookings go in the calendar.
export default function TreatmentEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { treatments, profile, status } = useStore()
  if (!profile.spaces.routines) return <SpaceOff title="Log treatment" space="Beauty" />
  const existing = id ? treatments.find((t) => t.id === id) : undefined
  if (id && !existing) {
    if (status.state === 'loading')
      return (
        <Screen>
          <Stack.Screen options={{ title: 'Treatment' }} />
          <LoadingState />
        </Screen>
      )
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Treatment' }} />
        <NotFoundState what="treatment" onBack={goBack} />
      </Screen>
    )
  }
  // Keyed so a different record starts with its own values.
  return <TreatmentFields key={existing?.id ?? 'new'} existing={existing} />
}

function TreatmentFields({ existing }: { existing?: Treatment }) {
  const { save, remove } = useStore()
  const [name, setName] = useState(existing?.name ?? '')
  const [date, setDate] = useState(existing?.date ?? todayKey())
  const [place, setPlace] = useState(existing?.place ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')

  async function submit() {
    const trimmed = name.trim()
    if (!trimmed) return 'Add a name for the treatment.'
    if (!isDateKey(date)) return 'Choose the date it happened.'
    if (date > todayKey()) return 'Choose today or an earlier day. Book future visits in your calendar.'
    await save('treatment', { name: trimmed, date, place: place.trim(), notes: notes.trim() }, existing?.id)
    goBack()
  }

  async function removeEntry() {
    if (!existing) return
    await remove('treatment', existing.id)
    goBack()
  }

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit treatment' : 'Log treatment' }} />
      <FormSheet
        submit={existing ? 'Save changes' : 'Save treatment'}
        onSubmit={submit}
        onDelete={existing ? removeEntry : undefined}
        deleteLabel="Remove this entry from your history?"
      >
        <Small>This records a treatment that already happened.</Small>
        <Field label="Treatment">
          <Input value={name} onChangeText={setName} placeholder="Facial, lash set, brow tint" maxLength={80} returnKeyType="next" />
        </Field>
        <DateField label="Date" value={date} onChange={setDate} />
        <Field label="Place" optional>
          <Input value={place} onChangeText={setPlace} placeholder="Salon or clinic name" maxLength={80} returnKeyType="next" />
        </Field>
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} placeholder="What you had, and anything to remember" multiline maxLength={1000} />
        </Field>
      </FormSheet>
    </>
  )
}
