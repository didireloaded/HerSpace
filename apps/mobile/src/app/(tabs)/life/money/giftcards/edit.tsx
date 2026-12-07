import { formatMoney, parseMoneyInput, type CurrencyCode } from '@her-space/domain'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { goBack, stripMeta } from '@/hooks'
import { blankItem, currencies, isDateKey, itemsIn } from '@/model'
import { useStore } from '@/store'
import { Choices, DateField, ErrorState, Field, FormSheet, Input, LoadingState, Pair, PrivacyNote, Screen, Small, SwitchField } from '@/ui'

// SHOP-10 gift card editor. Shop, balance and expiry are only what you type. The card number and PIN are never stored.
export default function GiftCardForm() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, status, reload, save, remove, notify } = useStore()
  const existing = itemsIn(items, 'giftcard').find((i) => i.id === id)
  const [name, setName] = useState(existing?.name ?? '')
  const [currency, setCurrency] = useState<CurrencyCode>(existing?.currency ?? 'NAD')
  const [balance, setBalance] = useState(existing?.amountMinor != null ? (existing.amountMinor / 100).toFixed(2) : '')
  const [until, setUntil] = useState(existing?.until ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [done, setDone] = useState(existing?.done ?? false)

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: existing ? 'Edit gift card' : 'New gift card' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Gift card' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  const parsed = balance.trim() ? parseMoneyInput(balance, currency) : null

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit gift card' : 'New gift card' }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter the shop name.'
          if (balance.trim() && (!parsed || parsed.amountMinor < 0)) return 'Enter the balance as a number, like 250.00, or leave it empty.'
          if (until && !isDateKey(until)) return 'Pick a valid date or clear it.'
          await save(
            'item',
            {
              ...blankItem('giftcard'),
              ...(existing ? stripMeta(existing) : {}),
              name: name.trim(),
              amountMinor: parsed ? parsed.amountMinor : null,
              currency,
              until,
              notes: notes.trim(),
              done,
            },
            existing?.id,
          )
          goBack()
          notify('Gift card saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('item', existing.id)
            goBack()
            notify('Gift card removed')
          })
        }
        deleteLabel="Remove this gift card?"
      >
        <Field label="Shop">
          <Input value={name} onChangeText={setName} maxLength={80} autoFocus={!existing} placeholder="Shop name" />
        </Field>
        <Pair>
          <Field label="Balance left" optional>
            <Input value={balance} onChangeText={setBalance} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
          </Field>
          <View style={{ flex: 1 }}>
            <Choices label="Currency" options={currencies} value={currency} onChange={setCurrency} />
          </View>
        </Pair>
        {parsed ? <Small>{formatMoney(parsed)}</Small> : null}
        <DateField label="Expires on" value={until} onChange={setUntil} optional />
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
        <SwitchField label="Used up" value={done} onChange={setDone} />
        <PrivacyNote>Do not enter the card number or PIN. They are not stored here.</PrivacyNote>
      </FormSheet>
    </>
  )
}
