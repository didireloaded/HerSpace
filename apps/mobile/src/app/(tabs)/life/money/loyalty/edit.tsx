import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { goBack, stripMeta } from '@/hooks'
import { blankItem, isDateKey, longDate } from '@/model'
import { useStore } from '@/store'
import { Choices, DateField, ErrorState, Field, FormSheet, Input, LoadingState, Screen, Small } from '@/ui'

const kinds = ['Airline', 'Hotel', 'Shop', 'Other'] as const

// TRAVEL-13 Loyalty programme editor. Every value is typed in. No membership number or login is stored, and points are never converted to money.
export default function LoyaltyEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, status, reload, save, remove, notify } = useStore()
  const existing = items.find((i) => i.id === id && i.collection === 'programme')
  const [name, setName] = useState(existing?.name ?? '')
  const [kind, setKind] = useState<(typeof kinds)[number] | ''>(kinds.find((k) => k === existing?.status) ?? '')
  const [tier, setTier] = useState(existing?.fields.tier ?? '')
  const [points, setPoints] = useState(existing?.quantity != null ? String(existing.quantity) : '')
  const [date, setDate] = useState(existing?.date ?? '')
  const [until, setUntil] = useState(existing?.until ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const title = existing ? 'Edit programme' : 'New programme'

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title }} />
        <LoadingState rows={2} />
      </Screen>
    )

  return (
    <>
      <Stack.Screen options={{ title }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter the programme name.'
          if (!kind) return 'Choose a type.'
          const trimmed = points.trim()
          if (trimmed && !/^\d{1,9}$/.test(trimmed)) return 'Enter points as a whole number, like 12500, or leave it empty.'
          if (date && !isDateKey(date)) return 'Pick a valid balance date or clear it.'
          if (until && !isDateKey(until)) return 'Pick a valid expiry date or clear it.'
          const base = existing ? stripMeta(existing) : blankItem('programme')
          await save(
            'item',
            {
              ...base,
              name: name.trim(),
              status: kind,
              quantity: trimmed ? Number(trimmed) : null,
              unit: 'points',
              date,
              until,
              notes: notes.trim(),
              fields: { ...base.fields, tier: tier.trim() },
            },
            existing?.id,
          )
          goBack()
          notify('Programme saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('item', existing.id)
            goBack()
            notify('Programme removed')
          })
        }
        deleteLabel="Remove this programme?"
      >
        <Small>Membership numbers and logins are not stored. Points are shown as entered and never turned into money.</Small>
        <Field label="Programme name">
          <Input value={name} onChangeText={setName} maxLength={80} accessibilityLabel="Programme name" />
        </Field>
        <Choices label="Type" options={kinds} value={kind} onChange={setKind} />
        <Field label="Tier" optional>
          <Input value={tier} onChangeText={setTier} maxLength={40} accessibilityLabel="Tier" />
        </Field>
        <Field label="Points balance" optional>
          <Input value={points} onChangeText={setPoints} keyboardType="number-pad" maxLength={9} accessibilityLabel="Points balance" />
        </Field>
        <DateField label="Balance as of" value={date} onChange={setDate} />
        <DateField label="Points expire on" value={until} onChange={setUntil} optional />
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline accessibilityLabel="Notes" />
        </Field>
        {date && isDateKey(date) ? <Small>{`Balance as of ${longDate(date)}`}</Small> : null}
      </FormSheet>
    </>
  )
}
