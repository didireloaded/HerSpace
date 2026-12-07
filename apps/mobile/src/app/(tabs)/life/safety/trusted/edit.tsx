import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { goBack, stripMeta } from '@/hooks'
import { blankPerson, peopleOf } from '@/model'
import { useStore } from '@/store'
import { Choices, ErrorState, Field, FormSheet, Input, LoadingState, PrivacyNote, Screen } from '@/ui'

const relations = ['Family', 'Partner', 'Friend', 'Neighbour', 'Colleague', 'Other'] as const
type Relation = (typeof relations)[number]

// SAFE-01 trusted person editor. Stores only what she types. Nothing is pre-filled and the person is never contacted or told by the app.
export default function TrustedContactEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { people, status, reload, save, remove, notify } = useStore()
  const existing = people.find((x) => x.id === id && x.kind === 'trusted')
  const [name, setName] = useState(existing?.name ?? '')
  const [relation, setRelation] = useState(existing?.relation ?? '')
  const [phone, setPhone] = useState(existing?.fields.phone ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const title = existing ? 'Edit person' : 'New person'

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
        <Stack.Screen options={{ title: 'Person' }} />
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
          if (phone.replace(/\D/g, '').length < 3) return 'Enter a phone number with at least 3 digits.'
          const base = existing ? stripMeta(existing) : blankPerson('trusted')
          const order = existing?.fields.order ?? String(peopleOf(people, 'trusted').length)
          await save(
            'person',
            {
              ...base,
              kind: 'trusted',
              name: name.trim(),
              relation: relation.trim(),
              notes: notes.trim(),
              fields: { ...base.fields, phone: phone.trim(), order },
            },
            existing?.id,
          )
          goBack()
          notify('Person saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('person', existing.id)
            goBack()
            notify('Person removed')
          })
        }
        deleteLabel="Remove this person?"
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
          <Input value={isPreset ? '' : relation} onChangeText={setRelation} maxLength={60} placeholder="Flatmate" />
        </Field>
        <Field label="Phone">
          <Input value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={30} autoCorrect={false} />
        </Field>
        <Field label="What you would want them to know or do" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
        <PrivacyNote>Stays on this phone. This person is not told they are listed and is not contacted by the app. Nothing is sent to them automatically.</PrivacyNote>
      </FormSheet>
    </>
  )
}
