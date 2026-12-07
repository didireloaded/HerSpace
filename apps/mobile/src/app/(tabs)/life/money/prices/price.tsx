import { formatMoney, parseMoneyInput, type CurrencyCode } from '@her-space/domain'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { goBack, stripMeta } from '@/hooks'
import { isHttps, priceCollection, productCollection } from '@/features/price-compare'
import { blankItem, currencies, isDateKey, itemsIn, todayKey } from '@/model'
import { useStore } from '@/store'
import { Choices, DateField, ErrorState, Field, FormSheet, Input, LoadingState, Pair, Screen, Small } from '@/ui'

// SHOP-03 price editor. The price and the date are what you saw and typed. Nothing is fetched or updated, and there are no alerts.
export default function PriceForm() {
  const { id, product } = useLocalSearchParams<{ id?: string; product?: string }>()
  const { items, status, reload, save, remove, notify } = useStore()
  const existing = itemsIn(items, priceCollection).find((i) => i.id === id)
  const productId = existing?.refId ?? product ?? ''
  const parent = itemsIn(items, productCollection).find((i) => i.id === productId)
  const [shop, setShop] = useState(existing?.name ?? '')
  const [currency, setCurrency] = useState<CurrencyCode>(existing?.currency ?? 'NAD')
  const [amount, setAmount] = useState(existing?.amountMinor != null ? (existing.amountMinor / 100).toFixed(2) : '')
  const [date, setDate] = useState(existing?.date ?? todayKey())
  const [link, setLink] = useState(existing?.link ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')

  const title = existing ? 'Edit price' : 'New price'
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
        <Stack.Screen options={{ title: 'Price' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  const parsed = amount.trim() ? parseMoneyInput(amount, currency) : null

  return (
    <>
      <Stack.Screen options={{ title }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!parent) return 'Open this from a product so the price has something to belong to.'
          if (!shop.trim()) return 'Enter the shop or site.'
          if (!parsed || parsed.amountMinor < 0) return 'Enter the price as a number, like 249.99.'
          if (date && !isDateKey(date)) return 'Pick a valid date.'
          if (!date) return 'Enter the date you saw this price.'
          if (link.trim() && !isHttps(link.trim())) return 'The link must start with https://, or leave it empty.'
          await save(
            'item',
            {
              ...blankItem(priceCollection),
              ...(existing ? stripMeta(existing) : {}),
              refId: parent.id,
              name: shop.trim(),
              amountMinor: parsed.amountMinor,
              currency,
              date,
              link: link.trim(),
              notes: notes.trim(),
            },
            existing?.id,
          )
          goBack()
          notify('Price saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('item', existing.id)
            goBack()
            notify('Price removed')
          })
        }
        deleteLabel="Remove this price?"
      >
        {parent ? <Small>For {parent.name}</Small> : <Small>No product chosen. Go back and open a product first.</Small>}
        <Field label="Shop or site">
          <Input value={shop} onChangeText={setShop} maxLength={80} autoFocus={!existing} placeholder="Shop name" />
        </Field>
        <Pair>
          <Field label="Price">
            <Input value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
          </Field>
          <View style={{ flex: 1 }}>
            <Choices label="Currency" options={currencies} value={currency} onChange={setCurrency} />
          </View>
        </Pair>
        {parsed ? <Small>{formatMoney(parsed)}</Small> : null}
        <DateField label="Date you saw it" value={date} onChange={setDate} />
        <Field label="Link" optional>
          <Input value={link} onChangeText={setLink} maxLength={300} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="https://" />
        </Field>
        <Field label="Note, such as size or delivery" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
      </FormSheet>
    </>
  )
}
