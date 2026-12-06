import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { goBack } from '@/hooks'
import { isDateKey, moodLabels, moods, todayKey, type Mood } from '@/model'
import { useStore } from '@/store'
import { Choices, DateField, Field, FormSheet, Input, PrivacyNote, Small } from '@/ui'

export default function MoodSheet() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { moods: logs, save, remove, notify } = useStore()
  const log = logs.find((m) => m.id === id)
  const [mood, setMood] = useState<Mood | ''>(log?.mood ?? '')
  const [date, setDate] = useState(log?.date ?? todayKey())
  const [note, setNote] = useState(log?.note ?? '')
  return (
    <>
      <Stack.Screen options={{ title: log ? 'Edit check-in' : 'How are you?' }} />
      <FormSheet
        submit="Save check-in"
        onSubmit={async () => {
          if (!mood) return 'Choose how you feel.'
          if (!isDateKey(date)) return 'Choose a date.'
          await save('mood', { mood, date, note: note.trim() }, log?.id)
          goBack()
          notify('Check-in saved')
        }}
        onDelete={
          log &&
          (async () => {
            await remove('mood', log.id)
            goBack()
            notify('Check-in deleted')
          })
        }
      >
        <Choices label="Right now I feel" options={moods} labels={moodLabels} value={mood} onChange={setMood} />
        <DateField label="Date" value={date} onChange={setDate} />
        <Field label="Note" optional>
          <Input value={note} onChangeText={setNote} maxLength={500} multiline placeholder="Anything you want to remember" />
        </Field>
        <Small>This is your own record. Her Space doesn’t score or interpret it.</Small>
        <PrivacyNote>Only you can see your check-ins.</PrivacyNote>
      </FormSheet>
    </>
  )
}
