import { randomUUID } from 'expo-crypto'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { goBack } from '@/hooks'
import { discardPhoto, keepFile } from '@/media'
import { isDateKey, progressAreas, todayKey, type ProgressArea } from '@/model'
import { PhotoField } from '@/photo-field'
import { useStore } from '@/store'
import { Choices, DateField, Field, FormSheet, Input, PrivacyNote } from '@/ui'

// B08 Progress photo
export default function ProgressPhoto() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { progress, save, remove, notify } = useStore()
  const entry = progress.find((x) => x.id === id)
  const [photo, setPhoto] = useState(entry?.photo ?? '')
  const [date, setDate] = useState(entry?.date ?? todayKey())
  const [area, setArea] = useState<ProgressArea>(entry?.area ?? 'Skin')
  const [note, setNote] = useState(entry?.note ?? '')
  return (
    <>
      <Stack.Screen options={{ title: entry ? 'Progress photo' : 'Add progress photo' }} />
      <FormSheet
        submit="Save"
        onSubmit={async () => {
          if (!photo) return 'Choose or take a photo.'
          if (!isDateKey(date)) return 'Choose a date.'
          const recordId = entry?.id ?? randomUUID()
          const stored = photo === entry?.photo ? photo : keepFile(photo, recordId, 'progress')
          await save('progress', { photo: stored, date, area, note: note.trim() }, recordId)
          if (entry?.photo && entry.photo !== stored) discardPhoto(entry.photo)
          goBack()
          notify('Photo saved')
        }}
        onDelete={
          entry &&
          (async () => {
            await remove('progress', entry.id)
            discardPhoto(entry.photo)
            goBack()
            notify('Photo deleted')
          })
        }
        deleteLabel="Delete this photo from Her Space?"
      >
        <PhotoField label="Photo" value={photo} onChange={setPhoto} ratio={0.8} hint="Your photo is re-saved inside Her Space only." />
        <DateField label="Date" value={date} onChange={setDate} />
        <Choices label="Area" options={progressAreas} value={area} onChange={setArea} />
        <Field label="Note" optional>
          <Input value={note} onChangeText={setNote} maxLength={300} multiline />
        </Field>
        <PrivacyNote>Only you can see progress photos.</PrivacyNote>
      </FormSheet>
    </>
  )
}
