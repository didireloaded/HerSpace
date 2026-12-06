import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { goBack, stripMeta } from '@/hooks'
import { availabilities, availabilityLabels, isDateKey, type Availability } from '@/model'
import { ReminderHint } from '@/reminder-hint'
import { useStore } from '@/store'
import { Choices, DateField, Field, FormSheet, Input, NotFoundState, PrivacyNote, Screen } from '@/ui'

// W15 availability sheet. One state at a time; the borrower’s name stays private.
export default function AvailabilitySheet() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { garments, save, notify } = useStore()
  const item = garments.find((g) => g.id === id)
  const [status, setStatus] = useState<Availability>(item?.status ?? 'available')
  const [lentTo, setLentTo] = useState(item?.lentTo ?? '')
  const [returnBy, setReturnBy] = useState(item?.returnBy ?? '')
  if (!item)
    return (
      <Screen>
        <NotFoundState what="item" onBack={goBack} />
      </Screen>
    )
  return (
    <FormSheet
      submit="Update status"
      onSubmit={async () => {
        if (status === 'lent' && returnBy && !isDateKey(returnBy)) return 'Choose a valid return date.'
        await save(
          'garment',
          {
            ...stripMeta(item),
            status,
            lentTo: status === 'lent' ? lentTo.trim() : '',
            returnBy: status === 'lent' ? returnBy : '',
          },
          item.id,
        )
        goBack()
        notify(`${item.name}: ${availabilityLabels[status].toLowerCase()}`)
      }}
    >
      <Choices label={item.name} options={availabilities} labels={availabilityLabels} value={status} onChange={setStatus} />
      {status === 'lent' && (
        <>
          <Field label="Lent to" optional>
            <Input value={lentTo} onChangeText={setLentTo} maxLength={60} autoCapitalize="words" />
          </Field>
          <DateField label="Due back" value={returnBy} onChange={setReturnBy} optional />
          {returnBy ? <ReminderHint category="wardrobe" /> : null}
          <PrivacyNote>Only you see who borrowed it. Nobody is contacted.</PrivacyNote>
        </>
      )}
    </FormSheet>
  )
}
