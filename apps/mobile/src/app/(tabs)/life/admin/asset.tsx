import { formatMoney, parseMoneyInput, type CurrencyCode } from '@her-space/domain'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { goBack } from '@/hooks'
import { assetCategories, currencies, isDateKey, type AssetCategory } from '@/model'
import { useStore } from '@/store'
import { Choices, DateField, ErrorState, Field, FormSheet, Input, LoadingState, Pair, Screen, Small } from '@/ui'

// LIFE-10 belonging editor. The value is only what you enter. No valuation or price is looked up or estimated.
export default function AssetForm() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { assets, status, reload, save, remove, notify } = useStore()
  const existing = assets.find((a) => a.id === id)
  const [name, setName] = useState(existing?.name ?? '')
  const [category, setCategory] = useState<AssetCategory | ''>(existing?.category ?? '')
  const [place, setPlace] = useState(existing?.place ?? '')
  const [serial, setSerial] = useState(existing?.serial ?? '')
  const [acquiredOn, setAcquiredOn] = useState(existing?.acquiredOn ?? '')
  const [currency, setCurrency] = useState<CurrencyCode>(existing?.currency ?? 'NAD')
  const [value, setValue] = useState(existing?.value != null ? (existing.value / 100).toFixed(2) : '')
  const [notes, setNotes] = useState(existing?.notes ?? '')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: existing ? 'Edit item' : 'New item' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Item' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  const parsed = value.trim() ? parseMoneyInput(value, currency) : null

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit item' : 'New item' }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter a name.'
          if (value.trim() && (!parsed || parsed.amountMinor < 0)) return 'Enter the value as a number, like 1200.00, or leave it empty.'
          if (acquiredOn && !isDateKey(acquiredOn)) return 'Pick a valid date or clear it.'
          await save(
            'asset',
            {
              name: name.trim(),
              category,
              place: place.trim(),
              serial: serial.trim(),
              acquiredOn,
              value: parsed ? parsed.amountMinor : null,
              currency,
              notes: notes.trim(),
            },
            existing?.id,
          )
          goBack()
          notify('Item saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('asset', existing.id)
            goBack()
            notify('Item removed')
          })
        }
        deleteLabel="Remove this item?"
      >
        <Field label="Name">
          <Input value={name} onChangeText={setName} maxLength={80} autoFocus={!existing} placeholder="Laptop" />
        </Field>
        <Choices
          label="Category"
          optional
          options={assetCategories}
          value={category}
          onChange={(c) => setCategory(c === category ? '' : c)}
        />
        <Field label="Where it is" optional>
          <Input value={place} onChangeText={setPlace} maxLength={80} placeholder="Study" />
        </Field>
        <Field label="Serial number" optional>
          <Input value={serial} onChangeText={setSerial} maxLength={80} autoCapitalize="characters" autoCorrect={false} />
        </Field>
        <DateField label="Date acquired" value={acquiredOn} onChange={setAcquiredOn} optional />
        <Pair>
          <Field label="Value" optional>
            <Input value={value} onChangeText={setValue} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
          </Field>
          <View style={{ flex: 1 }}>
            <Choices label="Currency" options={currencies} value={currency} onChange={setCurrency} />
          </View>
        </Pair>
        {parsed ? <Small>{formatMoney(parsed)}</Small> : null}
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
      </FormSheet>
    </>
  )
}
