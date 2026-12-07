import { randomUUID } from 'expo-crypto'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Linking, View } from 'react-native'
import { goBack, stripMeta } from '@/hooks'
import { discardPhoto, keepFile } from '@/media'
import { blankDoc } from '@/model'
import { PhotoField } from '@/photo-field'
import { useStore } from '@/store'
import { Action, Choices, ErrorState, Field, FormError, FormSheet, Input, LoadingState, PrivacyNote, Screen, Small } from '@/ui'
import { dialTarget, isDialable, isTravelDocType, travelDocTypes, type TravelDocType } from '@/features/travel-documents'

// TRAVEL-01 and TRAVEL-08 travel document editor. Photo from camera or library, kept on this phone, with an optional trip link and an insurer phone to call. No numbers, expiry dates or entry rules are stored.
export default function TravelDocumentEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { docs, projects, status, reload, save, remove, notify } = useStore()
  const existing = docs.find((d) => d.id === id && d.area === 'travel')
  const [title, setTitle] = useState(existing?.title ?? '')
  const [kind, setKind] = useState<TravelDocType | ''>(existing && isTravelDocType(existing.type) ? existing.type : '')
  const [file, setFile] = useState(existing?.file ?? '')
  const [tripId, setTripId] = useState(existing?.refId ?? '')
  const [phone, setPhone] = useState(existing?.fields.phone ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [callError, setCallError] = useState('')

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

  const trips = projects.filter((t) => t.kind === 'trip' && (!t.archived || t.id === existing?.refId))
  const tripLabels: Record<string, string> = Object.fromEntries(trips.map((t) => [t.id, t.title || 'Untitled trip']))

  async function call() {
    setCallError('')
    if (!isDialable(phone)) {
      setCallError('Enter a phone number first.')
      return
    }
    try {
      await Linking.openURL(dialTarget(phone))
    } catch {
      setCallError('Couldn’t open the dialler on this phone.')
    }
  }

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit document' : 'New document' }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!title.trim()) return 'Enter a title.'
          const recordId = existing?.id ?? randomUUID()
          const stored = !file || file === existing?.file ? file : keepFile(file, recordId, 'docs')
          const base = existing ? stripMeta(existing) : blankDoc('travel')
          const { phone: _old, ...otherFields } = base.fields ?? {}
          const insurerPhone = kind === 'Insurance' ? phone.trim() : ''
          await save(
            'doc',
            {
              ...base,
              title: title.trim(),
              type: kind,
              file: stored,
              refId: tripId,
              notes: notes.trim(),
              fields: insurerPhone ? { ...otherFields, phone: insurerPhone } : otherFields,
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
          <Input value={title} onChangeText={setTitle} maxLength={80} autoFocus={!existing} placeholder="Passport photo page" />
        </Field>
        <Choices
          label="Type"
          optional
          options={travelDocTypes}
          value={kind}
          onChange={(t) => setKind(t === kind ? '' : t)}
        />
        {trips.length ? (
          <Choices
            label="Trip"
            optional
            options={trips.map((t) => t.id)}
            labels={tripLabels}
            value={tripId}
            onChange={(t) => setTripId(t === tripId ? '' : t)}
          />
        ) : (
          <Small>Add a trip under Travel to link a document to it. Linking is optional.</Small>
        )}
        {kind === 'Insurance' ? (
          <View style={{ gap: 8 }}>
            <Field label="Insurer’s emergency phone" optional>
              <Input
                value={phone}
                onChangeText={setPhone}
                maxLength={30}
                keyboardType="phone-pad"
                placeholder="Type the number from your policy"
              />
            </Field>
            {phone.trim() ? (
              <Action secondary icon="phone" onPress={() => void call()}>
                Call insurer
              </Action>
            ) : null}
            <FormError message={callError} />
          </View>
        ) : null}
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
        <PrivacyNote>Don’t type passport or policy numbers here. Keep notes to what helps you find the document.</PrivacyNote>
      </FormSheet>
    </>
  )
}
