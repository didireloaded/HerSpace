import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { goBack, stripMeta } from '@/hooks'
import { blankPerson, peopleOf } from '@/model'
import { useStore } from '@/store'
import { Choices, ErrorState, Field, FormSheet, Input, LoadingState, PrivacyNote, Screen } from '@/ui'

const relations = ['Family', 'Neighbour', 'Doctor', 'Landlord', 'Security', 'Other'] as const
type Relation = (typeof relations)[number]

// HOME-11 emergency contact editor. Stores only what she types. No numbers are pre-filled and the contact is never messaged.
export default function HomeContactEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { people, status, reload, save, remove, notify } = useStore()
  const existing = people.find((x) => x.id === id && x.kind === 'emergency')
  const [name, setName] = useState(existing?.name ?? '')
  const [relation, setRelation] = useState(existing?.relation ?? '')
  const [phone, setPhone] = useState(existing?.fields.phone ?? '')
  const [phone2, setPhone2] = useState(existing?.fields.phone2 ?? '')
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

  const isPreset = (relations as readonly string[]).includes(relation)

  return (
    <>
      <Stack.Screen options={{ title }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter a name.'
          if (!validPhone(phone)) return 'Enter a phone number with at least 3 digits.'
          if (phone2.trim() && !validPhone(phone2)) return 'Enter the second number with at least 3 digits, or clear it.'
          const base = existing ? stripMeta(existing) : blankPerson('emergency')
          const order = existing?.fields.order ?? String(peopleOf(people, 'emergency').length)
          await save(
            'person',
            {
              ...base,
              kind: 'emergency',
              name: name.trim(),
              relation: relation.trim(),
              notes: notes.trim(),
              fields: { ...base.fields, phone: phone.trim(), phone2: phone2.trim(), order },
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
          <Input value={name} onChangeText={setName} maxLength={80} autoFocus={!existing} autoCapitalize="words" />
        </Field>
        <Choices<Relation>
          label="Who they are"
          optional
          options={relations}
          value={isPreset ? (relation as Relation) : ''}
          onChange={(r) => setRelation(r === relation ? '' : r)}
        />
        <Field label="Or describe them" optional>
          <Input value={isPreset ? '' : relation} onChangeText={setRelation} maxLength={60} placeholder="Plumber" />
        </Field>
        <Field label="Phone">
          <Input value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={30} autoCorrect={false} />
        </Field>
        <Field label="Second phone" optional>
          <Input value={phone2} onChangeText={setPhone2} keyboardType="phone-pad" maxLength={30} autoCorrect={false} />
        </Field>
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
        <PrivacyNote>Stays on this phone. This person is not contacted or told they are listed.</PrivacyNote>
      </FormSheet>
    </>
  )
}

function validPhone(value: string) {
  return value.replace(/\D/g, '').length >= 3
}
