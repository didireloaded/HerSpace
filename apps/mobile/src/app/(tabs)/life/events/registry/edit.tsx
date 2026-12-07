import { formatMoney, parseMoneyInput, type CurrencyCode } from '@her-space/domain'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { isHttpsLink, parseCount, registryCollection } from '@/features/registry'
import { goBack, stripMeta } from '@/hooks'
import { blankItem, currencies, isDateKey, itemsIn, todayKey } from '@/model'
import { useStore } from '@/store'
import { Choices, DateField, ErrorState, Field, FormSheet, Input, LoadingState, Pair, Screen, Small, SwitchField } from '@/ui'

// EVENT-11 gift editor. A private entry on this phone: no shop is contacted, nothing is bought, shared or suggested.
export default function RegistryEdit() {
  const { id, occasion } = useLocalSearchParams<{ id?: string; occasion?: string }>()
  const { items, status, reload, save, remove, notify } = useStore()
  const existing = itemsIn(items, registryCollection).find((i) => i.id === id)
  const [name, setName] = useState(existing?.name ?? '')
  const [quantity, setQuantity] = useState(String(existing?.quantity ?? 1))
  const [currency, setCurrency] = useState<CurrencyCode>(existing?.currency ?? 'NAD')
  const [price, setPrice] = useState(existing?.amountMinor != null ? (existing.amountMinor / 100).toFixed(2) : '')
  const [shop, setShop] = useState(existing?.fields.shop ?? '')
  const [link, setLink] = useState(existing?.link ?? '')
  const [done, setDone] = useState(existing?.done ?? false)
  const [date, setDate] = useState(existing?.date ?? '')
  const [from, setFrom] = useState(existing?.fields.from ?? '')
  const [thanked, setThanked] = useState(existing?.fields.thanked === 'yes')
  const [notes, setNotes] = useState(existing?.notes ?? '')

  const title = existing ? 'Edit gift' : 'New gift'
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
        <Stack.Screen options={{ title: 'Gift' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  const refId = existing?.refId || occasion || ''
  const parsed = price.trim() ? parseMoneyInput(price, currency) : null

  return (
    <>
      <Stack.Screen options={{ title }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!refId) return 'Open this from an occasion’s registry.'
          if (!name.trim()) return 'Enter the gift.'
          const count = parseCount(quantity)
          if (count === null) return 'Enter how many you want as a whole number, like 1.'
          if (price.trim() && (!parsed || parsed.amountMinor < 0)) return 'Enter the price as a number, like 250.00, or leave it empty.'
          if (link.trim() && !isHttpsLink(link.trim())) return 'The link must start with https://.'
          if (date && !isDateKey(date)) return 'Pick a valid date or clear it.'
          await save(
            'item',
            {
              ...(existing ? stripMeta(existing) : blankItem(registryCollection, currency)),
              name: name.trim(),
              refId,
              quantity: count,
              amountMinor: parsed ? parsed.amountMinor : null,
              currency,
              link: link.trim(),
              done,
              date: done ? date || todayKey() : '',
              notes: notes.trim(),
              fields: {
                ...(existing?.fields ?? {}),
                shop: shop.trim(),
                from: done ? from.trim() : '',
                thanked: done && thanked ? 'yes' : '',
              },
            },
            existing?.id,
          )
          goBack()
          notify('Gift saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('item', existing.id)
            goBack()
            notify('Gift removed')
          })
        }
        deleteLabel="Remove this gift?"
      >
        <Field label="Gift">
          <Input value={name} onChangeText={setName} maxLength={100} autoFocus={!existing} placeholder="Casserole dish" />
        </Field>
        <Field label="How many you want">
          <Input value={quantity} onChangeText={setQuantity} keyboardType="number-pad" maxLength={4} />
        </Field>
        <Pair>
          <Field label="Price" optional>
            <Input value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
          </Field>
          <View style={{ flex: 1 }}>
            <Choices label="Currency" options={currencies} value={currency} onChange={setCurrency} />
          </View>
        </Pair>
        {parsed ? <Small>{formatMoney(parsed)}</Small> : null}
        <Field label="Shop" optional>
          <Input value={shop} onChangeText={setShop} maxLength={80} />
        </Field>
        <Field label="Link" optional>
          <Input value={link} onChangeText={setLink} maxLength={300} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="https://" />
        </Field>
        <SwitchField label="Received" value={done} onChange={setDone} />
        {done ? (
          <>
            <DateField label="Date received" value={date} onChange={setDate} optional />
            <Field label="Who gave it" optional>
              <Input value={from} onChangeText={setFrom} maxLength={80} />
            </Field>
            <SwitchField label="Thank-you sent" value={thanked} onChange={setThanked} />
          </>
        ) : null}
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
        <Small>Kept on this phone only. Nothing is sent to a shop or to guests.</Small>
      </FormSheet>
    </>
  )
}
