import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { goBack } from '@/hooks'
import type { FragranceWish } from '@/model'
import { SpaceOff } from '@/space-off'
import { useStore } from '@/store'
import { Field, FormSheet, Input, LoadingState, NotFoundState, Screen, SwitchField } from '@/ui'

// Create and edit one scent on the personal wish list.
export default function FragranceWishEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { fragranceWishes, profile, status } = useStore()
  if (!profile.spaces.routines) return <SpaceOff title="Fragrance wish list" space="Beauty" />
  const existing = id ? fragranceWishes.find((w) => w.id === id) : undefined
  if (id && !existing) {
    if (status.state === 'loading')
      return (
        <Screen>
          <Stack.Screen options={{ title: 'Scent' }} />
          <LoadingState />
        </Screen>
      )
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Scent' }} />
        <NotFoundState what="scent" onBack={goBack} />
      </Screen>
    )
  }
  return <FragranceFields key={existing?.id ?? 'new'} existing={existing} />
}

function FragranceFields({ existing }: { existing?: FragranceWish }) {
  const { save, remove } = useStore()
  const [name, setName] = useState(existing?.name ?? '')
  const [house, setHouse] = useState(existing?.house ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [sampled, setSampled] = useState(existing?.sampled ?? false)

  async function submit() {
    const trimmed = name.trim()
    if (!trimmed) return 'Add the name of the scent.'
    await save('fragranceWish', { name: trimmed, house: house.trim(), notes: notes.trim(), sampled }, existing?.id)
    goBack()
  }

  async function removeEntry() {
    if (!existing) return
    await remove('fragranceWish', existing.id)
    goBack()
  }

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit scent' : 'Add a scent' }} />
      <FormSheet
        submit={existing ? 'Save changes' : 'Save scent'}
        onSubmit={submit}
        onDelete={existing ? removeEntry : undefined}
        deleteLabel="Remove this scent from your list?"
      >
        <Field label="Scent">
          <Input value={name} onChangeText={setName} placeholder="Scent name" maxLength={80} returnKeyType="next" />
        </Field>
        <Field label="House" optional>
          <Input value={house} onChangeText={setHouse} placeholder="Perfume house or brand" maxLength={80} returnKeyType="next" />
        </Field>
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} placeholder="What you like about it, and when you might wear it" multiline maxLength={1000} />
        </Field>
        <SwitchField label="I’ve smelled a sample" detail="Turn on once you’ve tried it on." value={sampled} onChange={setSampled} />
      </FormSheet>
    </>
  )
}
