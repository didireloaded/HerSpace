import { randomUUID } from 'expo-crypto'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { brandTypes, isBrandType, type BrandType } from '@/features/brand'
import { goBack, stripMeta } from '@/hooks'
import { discardPhoto, keepFile } from '@/media'
import { blankDoc } from '@/model'
import { PhotoField } from '@/photo-field'
import { useStore } from '@/store'
import { Choices, ErrorState, Field, FormSheet, Input, LoadingState, Screen } from '@/ui'

// BIZ-11 brand asset editor. Keeps one image on this phone. Nothing is generated, uploaded or shared.
export default function BrandAsset() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { docs, status, reload, save, remove, notify } = useStore()
  const existing = docs.find((d) => d.id === id && d.area === 'brand')
  const [title, setTitle] = useState(existing?.title ?? '')
  const [kind, setKind] = useState<BrandType | ''>(existing && isBrandType(existing.type) ? existing.type : '')
  const [file, setFile] = useState(existing?.file ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: existing ? 'Edit asset' : 'New asset' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Asset' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit asset' : 'New asset' }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!title.trim()) return 'Enter a title.'
          const changed = file !== (existing?.file ?? '')
          const kept = file && changed ? keepFile(file, existing?.id ?? randomUUID(), 'docs') : file
          const base = existing ? stripMeta(existing) : blankDoc('brand')
          await save('doc', { ...base, title: title.trim(), type: kind, file: kept, notes: notes.trim() }, existing?.id)
          if (changed && existing?.file) discardPhoto(existing.file)
          goBack()
          notify('Asset saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('doc', existing.id)
            discardPhoto(existing.file)
            goBack()
            notify('Asset removed')
          })
        }
        deleteLabel="Remove this asset and its image?"
      >
        <PhotoField label="Image" value={file} onChange={setFile} ratio={1} hint="The image is copied onto this phone. Nothing is uploaded or shared." />
        <Field label="Title">
          <Input value={title} onChangeText={setTitle} maxLength={80} autoFocus={!existing} />
        </Field>
        <Choices label="Type" optional options={brandTypes} value={kind} onChange={(t) => setKind(t === kind ? '' : t)} />
        <Field label="How to use it" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
      </FormSheet>
    </>
  )
}
