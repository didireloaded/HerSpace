import { randomUUID } from 'expo-crypto'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { goBack } from '@/hooks'
import { discardPhoto, keepFile } from '@/media'
import { hairActivities, isDateKey, todayKey } from '@/model'
import { PhotoField } from '@/photo-field'
import { useStore } from '@/store'
import { Choices, DateField, Field, FormSheet, Input, Small } from '@/ui'

const OTHER = 'Something else'

// B10 Hair activity
export default function HairLogSheet() {
  const { id, styleId } = useLocalSearchParams<{ id?: string; styleId?: string }>()
  const { hairLogs, hairStyles, save, remove, notify } = useStore()
  const log = hairLogs.find((l) => l.id === id)
  const preset = (hairActivities as readonly string[]).includes(log?.activity ?? 'Wash day')
  const [activity, setActivity] = useState(log ? (preset ? log.activity : OTHER) : styleId ? 'Style' : 'Wash day')
  const [custom, setCustom] = useState(log && !preset ? log.activity : '')
  const [date, setDate] = useState(log?.date ?? todayKey())
  const [note, setNote] = useState(log?.note ?? '')
  const [style, setStyle] = useState(log?.styleId ?? styleId ?? '')
  const [photo, setPhoto] = useState(log?.photo ?? '')
  return (
    <>
      <Stack.Screen options={{ title: log ? 'Edit hair activity' : 'Hair activity' }} />
      <FormSheet
        submit="Save log"
        onSubmit={async () => {
          const name = activity === OTHER ? custom.trim() : activity
          if (!name) return 'Describe what you did.'
          if (!isDateKey(date)) return 'Choose a date.'
          const recordId = log?.id ?? randomUUID()
          const stored = !photo || photo === log?.photo ? photo : keepFile(photo, recordId, 'hair')
          await save('hairLog', { activity: name, date, note: note.trim(), styleId: hairStyles.some((s) => s.id === style) ? style : '', photo: stored }, recordId)
          if (log?.photo && log.photo !== stored) discardPhoto(log.photo)
          goBack()
          notify('Saved to your hair journey')
        }}
        onDelete={
          log &&
          (async () => {
            await remove('hairLog', log.id)
            discardPhoto(log.photo)
            goBack()
            notify('Log deleted')
          })
        }
      >
        <Choices label="What did you do?" options={[...hairActivities, OTHER]} value={activity} onChange={setActivity} />
        {activity === OTHER && (
          <Field label="Activity">
            <Input value={custom} onChangeText={setCustom} maxLength={40} placeholder="Hot oil treatment" autoFocus />
          </Field>
        )}
        <DateField label="Date" value={date} onChange={setDate} />
        {hairStyles.length > 0 && (
          <Choices
            label="Style"
            optional
            options={['', ...hairStyles.map((s) => s.id)]}
            labels={Object.fromEntries([['', 'None'], ...hairStyles.map((s) => [s.id, s.name])])}
            value={style}
            onChange={setStyle}
          />
        )}
        <Field label="Notes" optional>
          <Input value={note} onChangeText={setNote} maxLength={500} multiline placeholder="Products, how long it took, how it felt" />
        </Field>
        <PhotoField label="Photo" value={photo} onChange={setPhoto} />
        <Small>Your own notes, for any hair type. Her Space doesn’t give treatment advice.</Small>
      </FormSheet>
    </>
  )
}
