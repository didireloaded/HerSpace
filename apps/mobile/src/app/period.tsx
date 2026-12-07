import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { goBack } from '@/hooks'
import { isDateKey, todayKey } from '@/model'
import { useStore } from '@/store'
import { DateField, Field, FormSheet, Input, PrivacyNote, Small } from '@/ui'

// Record or edit a period. Only what the user enters is stored; nothing is predicted.
export default function PeriodSheet() {
  // `end` comes from "Log period end": it pre-fills the end of an ongoing period, which the user can still change.
  const params = useLocalSearchParams<{ id?: string; start?: string; end?: string }>()
  const { periods, save, remove, notify } = useStore()
  const period = periods.find((x) => x.id === params.id)
  const [start, setStart] = useState(period?.start ?? (params.start && isDateKey(params.start) ? params.start : todayKey()))
  const endingNow = !!period && !period.end && !!params.end && isDateKey(params.end)
  const [end, setEnd] = useState(period?.end || (endingNow ? params.end! : ''))
  const [note, setNote] = useState(period?.note ?? '')
  return (
    <>
      <Stack.Screen options={{ title: endingNow ? 'Log period end' : period ? 'Edit period' : 'Log period' }} />
      <FormSheet
        submit={endingNow ? 'Save end date' : period ? 'Save changes' : 'Save period'}
        onSubmit={async () => {
          if (!isDateKey(start)) return 'Choose the day it started.'
          if (start > todayKey()) return 'The start can’t be in the future.'
          if (end && !isDateKey(end)) return 'Choose a valid end date.'
          if (end && end < start) return 'The end can’t be before the start.'
          if (end && end > todayKey()) return 'The end can’t be in the future.'
          if (periods.some((x) => x.id !== period?.id && x.start === start)) return 'You already logged a period starting that day.'
          await save('period', { start, end, note: note.trim() }, period?.id)
          goBack()
          notify(endingNow ? 'End date saved' : period ? 'Period updated' : 'Period saved')
        }}
        onDelete={
          period &&
          (async () => {
            await remove('period', period.id)
            goBack()
            notify('Period deleted')
          })
        }
        deleteLabel="Delete this period from your log?"
      >
        <DateField label="Started" value={start} onChange={setStart} />
        <DateField label="Ended" value={end} onChange={setEnd} optional />
        <Small>Leave the end empty while it’s ongoing. You can add it later.</Small>
        <Field label="Note" optional>
          <Input value={note} onChangeText={setNote} maxLength={300} multiline />
        </Field>
        <PrivacyNote>Your logs stay on this phone and only you can see them.</PrivacyNote>
      </FormSheet>
    </>
  )
}
