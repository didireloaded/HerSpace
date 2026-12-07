import { formatMoney, parseMoneyInput, type CurrencyCode } from '@her-space/domain'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { expenseCategories, expenseCollection, type ExpenseCategory } from '@/features/travel-expenses'
import { goBack, stripMeta } from '@/hooks'
import { discardPhoto, keepFile } from '@/media'
import { blankItem, currencies, isDateKey, todayKey } from '@/model'
import { PhotoField } from '@/photo-field'
import { useStore } from '@/store'
import { Choices, DateField, ErrorState, Field, FormSheet, Input, LoadingState, Pair, Screen, Small } from '@/ui'

// TRAVEL-04 expense editor. Amounts stay in the currency typed. No conversion, no card details.
export default function TravelExpenseForm() {
  const { id, trip } = useLocalSearchParams<{ id?: string; trip?: string }>()
  const { items, status, reload, save, remove, notify } = useStore()
  const existing = items.find((i) => i.id === id && i.collection === expenseCollection)
  const tripId = existing?.refId ?? trip ?? ''
  const [name, setName] = useState(existing?.name ?? '')
  const [amount, setAmount] = useState(existing?.amountMinor != null ? (existing.amountMinor / 100).toFixed(2) : '')
  const [currency, setCurrency] = useState<CurrencyCode>(existing?.currency ?? 'NAD')
  const [date, setDate] = useState(existing?.date ?? todayKey())
  const [category, setCategory] = useState<ExpenseCategory | ''>((existing?.status as ExpenseCategory) ?? '')
  const [paidWith, setPaidWith] = useState(existing?.fields.paidWith ?? '')
  const [photo, setPhoto] = useState(existing?.photo ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Expense' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Expense' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  const parsed = amount.trim() ? parseMoneyInput(amount, currency) : null

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit expense' : 'New expense' }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!tripId) return 'Open this from a trip so the expense has somewhere to go.'
          if (!name.trim()) return 'Enter what the expense was for.'
          if (!parsed || parsed.amountMinor <= 0) return 'Enter the amount as a number, like 120.50.'
          if (!isDateKey(date)) return 'Pick the date.'
          let kept = photo
          if (photo && photo !== existing?.photo) kept = keepFile(photo, existing?.id ?? 'expense', 'items')
          if (existing?.photo && existing.photo !== kept) discardPhoto(existing.photo)
          const base = existing ? stripMeta(existing) : blankItem(expenseCollection, currency)
          await save(
            'item',
            {
              ...base,
              collection: expenseCollection,
              refId: tripId,
              name: name.trim(),
              amountMinor: parsed.amountMinor,
              currency,
              date,
              status: category,
              photo: kept,
              notes: notes.trim(),
              fields: { ...base.fields, paidWith: paidWith.trim() },
            },
            existing?.id,
          )
          goBack()
          notify('Expense saved')
        }}
        onDelete={
          existing &&
          (async () => {
            if (existing.photo) discardPhoto(existing.photo)
            await remove('item', existing.id)
            goBack()
            notify('Expense removed')
          })
        }
        deleteLabel="Remove this expense and its receipt photo?"
      >
        <Field label="What for">
          <Input value={name} onChangeText={setName} maxLength={80} autoFocus={!existing} placeholder="Train tickets" />
        </Field>
        <Pair>
          <Field label="Amount">
            <Input value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
          </Field>
          <View style={{ flex: 1 }}>
            <Choices label="Currency" options={currencies} value={currency} onChange={setCurrency} />
          </View>
        </Pair>
        {parsed ? <Small>{formatMoney(parsed)}. Kept in this currency, never converted.</Small> : null}
        <DateField label="Date" value={date} onChange={setDate} />
        <Choices
          label="Category"
          optional
          options={expenseCategories}
          value={category}
          onChange={(c) => setCategory(c === category ? '' : c)}
        />
        <Field label="How you paid" optional>
          <Input value={paidWith} onChangeText={setPaidWith} maxLength={60} placeholder="Cash" />
        </Field>
        <Small>Do not enter card numbers or PINs.</Small>
        <PhotoField label="Receipt photo" value={photo} onChange={setPhoto} />
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
      </FormSheet>
    </>
  )
}
