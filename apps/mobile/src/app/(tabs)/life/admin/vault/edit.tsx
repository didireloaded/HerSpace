import { randomUUID } from 'expo-crypto'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { goBack, stripMeta } from '@/hooks'
import { discardPhoto, keepFile } from '@/media'
import { blankDoc, isDateKey } from '@/model'
import { PhotoField } from '@/photo-field'
import { useStore } from '@/store'
import { Choices, DateField, ErrorState, Field, FormSheet, Input, LoadingState, PrivacyNote, Screen } from '@/ui'
import { isVaultType, vaultTypes, type VaultType } from '@/features/vault'

// LIFE-01 and LIFE-05 document editor. Photo from camera or library, kept on this phone. No text is read from the photo and no expiry alerts are set.
export default function VaultEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { docs, status, reload, save, remove, notify } = useStore()
  const existing = docs.find((d) => d.id === id && d.area === 'personal')
  const [title, setTitle] = useState(existing?.title ?? '')
  const [kind, setKind] = useState<VaultType | ''>(existing && isVaultType(existing.type) ? existing.type : '')
  const [file, setFile] = useState(existing?.file ?? '')
  const [issuedOn, setIssuedOn] = useState(existing?.issuedOn ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: existing ? 'Edit document' : 'New document' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Document' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit document' : 'New document' }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!title.trim()) return 'Enter a title.'
          if (issuedOn && !isDateKey(issuedOn)) return 'Pick a valid date or clear it.'
          const recordId = existing?.id ?? randomUUID()
          const stored = !file || file === existing?.file ? file : keepFile(file, recordId, 'docs')
          await save(
            'doc',
            {
              ...(existing ? stripMeta(existing) : blankDoc('personal')),
              title: title.trim(),
              type: kind,
              file: stored,
              issuedOn,
              notes: notes.trim(),
            },
            existing?.id,
          )
          if (existing?.file && existing.file !== stored) discardPhoto(existing.file)
          goBack()
          notify('Document saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('doc', existing.id)
            discardPhoto(existing.file)
            goBack()
            notify('Document removed')
          })
        }
        deleteLabel="Remove this document and its photo from Her Space?"
      >
        <PhotoField
          label="Photo of the document"
          value={file}
          onChange={setFile}
          ratio={0.8}
          hint="Saved inside Her Space on this phone only. Not uploaded and not encrypted. Nothing is read from the photo."
        />
        <Field label="Title">
          <Input value={title} onChangeText={setTitle} maxLength={80} autoFocus={!existing} placeholder="Tenancy agreement" />
        </Field>
        <Choices
          label="Type"
          optional
          options={vaultTypes}
          value={kind}
          onChange={(t) => setKind(t === kind ? '' : t)}
        />
        <DateField label="Date issued" value={issuedOn} onChange={setIssuedOn} optional />
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
        <PrivacyNote>Don’t type ID, passport or card numbers here. Keep notes to what helps you find the document.</PrivacyNote>
      </FormSheet>
    </>
  )
}
