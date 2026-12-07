import { randomUUID } from 'expo-crypto'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { goBack, stripMeta } from '@/hooks'
import { discardPhoto, keepFile } from '@/media'
import { blankItem, itemsIn } from '@/model'
import { PhotoField } from '@/photo-field'
import { useStore } from '@/store'
import { ErrorState, Field, FormSheet, Input, LoadingState, Screen, Small } from '@/ui'

// EVENT-14 add or edit one event photo (?occasion=, ?id=). One photo at a time from the library or camera. Deleting discards the stored copy. No sharing, no face recognition.
export default function AlbumPhoto() {
  const { occasion, id } = useLocalSearchParams<{ occasion?: string; id?: string }>()
  const { status, reload, projects, items, save, remove, notify } = useStore()
  const existing = itemsIn(items, 'event-photo').find((i) => i.id === id)
  const [name, setName] = useState(existing?.name ?? '')
  const [photo, setPhoto] = useState(existing?.photo ?? '')
  const [people, setPeople] = useState(existing?.fields.people ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const refId = existing?.refId || occasion || ''
  const occ = projects.find((x) => x.id === refId && x.kind === 'occasion')
  const header = <Stack.Screen options={{ title: existing ? 'Edit photo' : 'Add a photo' }} />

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
  if (!occ)
    return (
      <Screen>
        {header}
        <ErrorState message="This occasion could not be found. Go back and choose one." onRetry={reload} />
      </Screen>
    )

  return (
    <>
      {header}
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!photo) return 'Add a photo.'
          if (!name.trim()) return 'Write a short caption.'
          const recordId = existing?.id ?? randomUUID()
          const stored = photo === existing?.photo ? photo : keepFile(photo, recordId, 'items')
          const fields = { ...(existing?.fields ?? {}) }
          if (people.trim()) fields.people = people.trim()
          else delete fields.people
          await save(
            'item',
            {
              ...(existing ? stripMeta(existing) : blankItem('event-photo')),
              refId,
              name: name.trim(),
              photo: stored,
              notes: notes.trim(),
              fields,
            },
            recordId,
          )
          if (existing?.photo && existing.photo !== stored) discardPhoto(existing.photo)
          goBack()
          notify('Photo saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('item', existing.id)
            discardPhoto(existing.photo)
            goBack()
            notify('Photo deleted')
          })
        }
        deleteLabel="Delete this photo? Its stored copy is removed from this phone."
      >
        <Small>{`${occ.title || 'Untitled occasion'}. This album is private and there is no sharing.`}</Small>
        <PhotoField label="Photo" value={photo} onChange={setPhoto} ratio={1} hint="Your photo stays on this phone. It is not scanned or tagged." />
        <Field label="Caption">
          <Input value={name} onChangeText={setName} maxLength={80} placeholder="First dance" />
        </Field>
        <Field label="Who is in it" optional>
          <Input value={people} onChangeText={setPeople} maxLength={200} placeholder="Names you type, separated by commas" />
        </Field>
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
      </FormSheet>
    </>
  )
}
