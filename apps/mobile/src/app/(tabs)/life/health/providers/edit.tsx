import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Linking, View } from 'react-native'
import { goBack, stripMeta } from '@/hooks'
import { blankPerson } from '@/model'
import { useStore } from '@/store'
import { space } from '@/theme'
import { Action, Chip, ErrorState, Field, FormSheet, Input, LoadingState, NotFoundState, Screen, Small } from '@/ui'

const types = ['GP', 'Dentist', 'Optometrist', 'Gynaecologist', 'Pharmacy', 'Clinic', 'Therapist', 'Other']

// HEALTH-14 Healthcare contact editor. Contact details and practical notes only. No conditions, medication or visit history; Call only opens the dialler.
export default function HealthProviderForm() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { status, reload, people, save, remove, notify } = useStore()
  const existing = people.find((x) => x.id === id && x.kind === 'health-provider')
  const [name, setName] = useState(existing?.name ?? '')
  const [kind, setKind] = useState(existing?.relation ?? '')
  const [practice, setPractice] = useState(existing?.fields.practice ?? '')
  const [phone, setPhone] = useState(existing?.fields.phone ?? '')
  const [address, setAddress] = useState(existing?.fields.address ?? '')
  const [hours, setHours] = useState(existing?.fields.hours ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [callError, setCallError] = useState('')

  const header = <Stack.Screen options={{ title: existing ? 'Edit contact' : 'New contact' }} />
  if (status.state === 'error')
    return (
      <Screen>
        {header}
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        {header}
        <LoadingState rows={3} />
      </Screen>
    )
  if (id && !existing)
    return (
      <Screen>
        {header}
        <NotFoundState what="contact" onBack={goBack} />
      </Screen>
    )

  const cleanPhone = phone.trim()

  return (
    <>
      {header}
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter a name.'
          if (cleanPhone && !/^[+()\d\s.-]{3,}$/.test(cleanPhone)) return 'Use digits, spaces, + and brackets only for the phone number.'
          const base = existing ? stripMeta(existing) : blankPerson('health-provider')
          await save(
            'person',
            {
              ...base,
              kind: 'health-provider',
              name: name.trim(),
              relation: kind.trim(),
              notes: notes.trim(),
              fields: { ...base.fields, practice: practice.trim(), phone: cleanPhone, address: address.trim(), hours: hours.trim() },
            },
            existing?.id,
          )
          goBack()
          notify(existing ? 'Contact updated' : 'Contact saved')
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
          <Input value={name} onChangeText={setName} maxLength={80} autoCapitalize="words" />
        </Field>
        <Field label="Type" optional>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
            {types.map((t) => (
              <Chip key={t} label={t} selected={kind.trim() === t} onPress={() => setKind(t)} />
            ))}
          </View>
          <Input value={kind} onChangeText={setKind} maxLength={40} placeholder="Or type another" />
        </Field>
        <Field label="Practice or hospital" optional>
          <Input value={practice} onChangeText={setPractice} maxLength={100} autoCapitalize="words" />
        </Field>
        <Field label="Phone" optional>
          <Input value={phone} onChangeText={setPhone} maxLength={30} keyboardType="phone-pad" />
        </Field>
        {cleanPhone ? (
          <>
            <Action
              secondary
              icon="phone"
              onPress={() => {
                setCallError('')
                Linking.openURL(`tel:${cleanPhone.replace(/\s+/g, '')}`).catch(() => setCallError('Couldn’t open the phone dialler.'))
              }}
            >
              Call
            </Action>
            {callError ? <Small>{callError}</Small> : null}
          </>
        ) : null}
        <Field label="Address" optional>
          <Input value={address} onChangeText={setAddress} maxLength={160} multiline />
        </Field>
        <Field label="Opening hours" optional>
          <Input value={hours} onChangeText={setHours} maxLength={160} multiline placeholder="In your own words" />
        </Field>
        <Field label="Practical notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={300} multiline />
          <Small>Parking, booking, who to ask for</Small>
        </Field>
        <Small>Health details do not belong in the notes here. This is a contact list only, kept on this phone and never shown on Today or in notifications.</Small>
      </FormSheet>
    </>
  )
}
