import { formatMoney, parseMoneyInput, type CurrencyCode } from '@her-space/domain'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { COST, costCategories, paidOf, type CostCategory } from '@/features/event-budget'
import { goBack, stripMeta } from '@/hooks'
import { blankItem, currencies, isDateKey } from '@/model'
import { useStore } from '@/store'
import { Choices, DateField, ErrorState, Field, FormSheet, Input, LoadingState, Pair, Screen, Small } from '@/ui'

// EVENT-08 cost line editor. Amounts are only what she types. No payment is made or checked with a bank.
export default function CostForm() {
  const { id, occasion } = useLocalSearchParams<{ id?: string; occasion?: string }>()
  const { items, status, reload, save, remove, notify } = useStore()
  const existing = items.find((i) => i.id === id && i.collection === COST)
  const refId = existing?.refId ?? occasion ?? ''
  const [name, setName] = useState(existing?.name ?? '')
  const [category, setCategory] = useState<CostCategory>((costCategories.find((c) => c === existing?.status) ?? 'Other'))
  const [currency, setCurrency] = useState<CurrencyCode>(existing?.currency ?? 'NAD')
  const [planned, setPlanned] = useState(existing?.amountMinor != null ? (existing.amountMinor / 100).toFixed(2) : '')
  const [paid, setPaid] = useState(existing && paidOf(existing) ? (paidOf(existing) / 100).toFixed(2) : '')
  const [until, setUntil] = useState(existing?.until ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Cost' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Cost' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  const parsedPlanned = planned.trim() ? parseMoneyInput(planned, currency) : null
  const parsedPaid = paid.trim() ? parseMoneyInput(paid, currency) : null

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit cost' : 'New cost' }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!refId) return 'Open this from an occasion’s budget.'
          if (!name.trim()) return 'Enter what the cost is for.'
          if (planned.trim() && (!parsedPlanned || parsedPlanned.amountMinor < 0)) return 'Enter the planned amount as a number, like 1200.00, or leave it empty.'
          if (paid.trim() && (!parsedPaid || parsedPaid.amountMinor < 0)) return 'Enter the amount paid as a number, like 300.00, or leave it empty.'
          if (until && !isDateKey(until)) return 'Pick a valid date or clear it.'
          const base = existing ? stripMeta(existing) : blankItem(COST, currency)
          await save(
            'item',
            {
              ...base,
              collection: COST,
              refId,
              name: name.trim(),
              status: category,
              amountMinor: parsedPlanned ? parsedPlanned.amountMinor : null,
              currency,
              until,
              notes: notes.trim(),
              fields: { ...base.fields, paidMinor: String(parsedPaid ? parsedPaid.amountMinor : 0) },
            },
            existing?.id,
          )
          goBack()
          notify('Cost saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('item', existing.id)
            goBack()
            notify('Cost removed')
          })
        }
        deleteLabel="Remove this cost?"
      >
        <Field label="What">
          <Input value={name} onChangeText={setName} maxLength={80} autoFocus={!existing} placeholder="Venue hire" />
        </Field>
        <Choices label="Category" options={costCategories} value={category} onChange={setCategory} />
        <Pair>
          <Field label="Planned amount" optional>
            <Input value={planned} onChangeText={setPlanned} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
          </Field>
          <View style={{ flex: 1 }}>
            <Choices label="Currency" options={currencies} value={currency} onChange={setCurrency} />
          </View>
        </Pair>
        {parsedPlanned ? <Small>{formatMoney(parsedPlanned)}</Small> : null}
        <Field label="Paid so far" optional>
          <Input value={paid} onChangeText={setPaid} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
        </Field>
        <Small>Same currency as the planned amount. This is a note of what you paid. Nothing is paid or checked with a bank.</Small>
        <DateField label="Due date" value={until} onChange={setUntil} optional />
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
      </FormSheet>
    </>
  )
}
