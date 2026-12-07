import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { contactRelations, hasDigits, tripContactKind, type ContactRelation } from '@/features/travel-contacts'
import { goBack, stripMeta } from '@/hooks'
import { blankPerson } from '@/model'
import { useStore } from '@/store'
import { Choices, ErrorState, Field, FormSheet, Input, LoadingState, PrivacyNote, Screen } from '@/ui'

// TRAVEL-10 Destination contact editor. Saves what she types for a trip. No numbers are suggested or checked, and nobody is contacted.
export default function TripContactForm() {
  const { id, trip } = useLocalSearchParams<{ id?: string; trip?: string }>()
  const { people, projects, status, reload, save, remove, notify } = useStore()
  const existing = people.find((c) => c.id === id && c.kind === tripContactKind)
  const [name, setName] = useState(existing?.name ?? '')
  const [relation, setRelation] = useState<ContactRelation | ''>(
    contactRelations.find((r) => r === existing?.relation) ?? '',
  )
  const [phone, setPhone] = useState(existing?.fields.phone ?? '')
  const [address, setAddress] = useState(existing?.fields.address ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const title = existing ? 'Edit contact' : 'New contact'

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
        <Stack.Screen options={{ title: 'Contact' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  const tripId = existing?.fields.refId || trip || ''
  const tripOk = projects.some((t) => t.id === tripId && t.kind === 'trip')

  return (
    <>
      <Stack.Screen options={{ title }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!tripOk) return 'Open this from a trip’s contact list so it knows which trip it belongs to.'
          if (!name.trim()) return 'Enter a name.'
          if (!phone.trim() || !hasDigits(phone)) return 'Enter a phone number, with the country code.'
          const base = existing ? stripMeta(existing) : blankPerson(tripContactKind)
          await save(
            'person',
            {
              ...base,
              name: name.trim(),
              relation,
              notes: notes.trim(),
              fields: { ...base.fields, refId: tripId, phone: phone.trim(), address: address.trim() },
            },
            existing?.id,
          )
          goBack()
          notify('Contact saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('person', existing.id)
            goBack()
            notify('Contact removed')
          })
        }
        deleteLabel="Remove this contact?"
      >
        <Field label="Name">
          <Input value={name} onChangeText={setName} maxLength={80} autoFocus={!existing} placeholder="Hotel front desk" />
        </Field>
        <Choices
          label="What they are"
          optional
          options={contactRelations}
          value={relation}
          onChange={(r) => setRelation(r === relation ? '' : r)}
        />
        <Field label="Phone, with country code">
          <Input
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            maxLength={30}
            autoCorrect={false}
            placeholder="+264 …"
          />
        </Field>
        <Field label="Address" optional>
          <Input value={address} onChangeText={setAddress} maxLength={200} multiline />
        </Field>
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
        <PrivacyNote>Only what you type is saved, on this phone. Nothing is looked up, checked or sent, and no numbers are filled in for you.</PrivacyNote>
      </FormSheet>
    </>
  )
}
