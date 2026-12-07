import { formatMoney, parseMoneyInput, type CurrencyCode } from '@her-space/domain'
import { randomUUID } from 'expo-crypto'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { BIZ_ENTRY, categoryOf, entryKindLabels, entryKinds, kindOf, usedCategories, type EntryKind } from '@/features/biz-money'
import { goBack, stripMeta } from '@/hooks'
import { discardPhoto, keepFile } from '@/media'
import { blankItem, currencies, isDateKey, itemsIn, todayKey } from '@/model'
import { PhotoField } from '@/photo-field'
import { useStore } from '@/store'
import { space } from '@/theme'
import { Chip, Choices, DateField, ErrorState, Field, FieldLabel, FormSheet, Input, LoadingState, Pair, Screen, Small } from '@/ui'

// BIZ-07 entry editor. Records what she typed: no tax, no bank link. Do not store card numbers or account numbers in notes or on receipts you keep here.
export default function BusinessMoneyEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, status, reload, save, remove, notify } = useStore()
  const entries = itemsIn(items, BIZ_ENTRY)
  const existing = entries.find((i) => i.id === id)
  const [kind, setKind] = useState<EntryKind>(existing ? kindOf(existing) : 'expense')
  const [name, setName] = useState(existing?.name ?? '')
  const [currency, setCurrency] = useState<CurrencyCode>(existing?.currency ?? 'NAD')
  const [amount, setAmount] = useState(existing?.amountMinor != null ? (existing.amountMinor / 100).toFixed(2) : '')
  const [date, setDate] = useState(existing?.date ?? todayKey())
  const [category, setCategory] = useState(existing ? categoryOf(existing) : '')
  const [party, setParty] = useState(existing?.fields.party ?? '')
  const [photo, setPhoto] = useState(existing?.photo ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')

  const title = existing ? 'Edit entry' : 'Add entry'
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
        <Stack.Screen options={{ title: 'Entry' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  const used = usedCategories(entries)
  const parsed = amount.trim() ? parseMoneyInput(amount, currency) : null

  return (
    <>
      <Stack.Screen options={{ title }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter what this was for.'
          if (!parsed || parsed.amountMinor <= 0) return 'Enter an amount above zero, like 250.00.'
          if (!isDateKey(date)) return 'Pick a date.'
          const recordId = existing?.id ?? randomUUID()
          let stored = existing?.photo ?? ''
          if (photo !== stored) {
            stored = photo ? keepFile(photo, recordId, 'items') : ''
            if (existing?.photo) discardPhoto(existing.photo)
          }
          const base = existing ? stripMeta(existing) : blankItem(BIZ_ENTRY, currency)
          await save(
            'item',
            {
              ...base,
              status: kind,
              name: name.trim(),
              amountMinor: parsed.amountMinor,
              currency,
              date,
              photo: stored,
              notes: notes.trim(),
              fields: { ...base.fields, category: category.trim(), party: party.trim() },
            },
            existing?.id,
          )
          goBack()
          notify('Entry saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('item', existing.id)
            if (existing.photo) discardPhoto(existing.photo)
            goBack()
            notify('Entry removed')
          })
        }
        deleteLabel="Remove this entry and its receipt photo?"
      >
        <Choices label="Type" options={entryKinds} labels={entryKindLabels} value={kind} onChange={setKind} />
        <Field label="What it was for">
          <Input value={name} onChangeText={setName} maxLength={80} autoFocus={!existing} placeholder="Printer paper" />
        </Field>
        <Pair>
          <Field label="Amount">
            <Input value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
          </Field>
          <View style={{ flex: 1 }}>
            <Choices label="Currency" options={currencies} value={currency} onChange={setCurrency} />
          </View>
        </Pair>
        {parsed && parsed.amountMinor > 0 ? <Small>{formatMoney(parsed)}</Small> : null}
        <DateField label="Date" value={date} onChange={setDate} />
        <Field label="Category" optional>
          <Input value={category} onChangeText={setCategory} maxLength={40} placeholder="Supplies" />
        </Field>
        {used.length ? (
          <View style={{ gap: space.s }}>
            <FieldLabel label="Categories you have used" optional />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
              {used.map((c) => (
                <Chip key={c} label={c} selected={category.trim() === c} onPress={() => setCategory(c)} />
              ))}
            </View>
          </View>
        ) : null}
        <Field label={kind === 'income' ? 'Received from' : 'Paid to'} optional>
          <Input value={party} onChangeText={setParty} maxLength={80} />
        </Field>
        <PhotoField label="Receipt photo" value={photo} onChange={setPhoto} />
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
        <Small>Do not enter card or account numbers. Everything stays on this phone.</Small>
      </FormSheet>
    </>
  )
}
