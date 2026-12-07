import { formatMoney, parseMoneyInput, type CurrencyCode } from '@her-space/domain'
import { randomUUID } from 'expo-crypto'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { goBack } from '@/hooks'
import { discardPhoto, keepFile } from '@/media'
import { blankItem, currencies, itemsIn } from '@/model'
import { PhotoField } from '@/photo-field'
import { useStore } from '@/store'
import { Choices, ErrorState, Field, FormSheet, Input, LoadingState, Pair, Screen, Small, SwitchField } from '@/ui'

// BIZ-03 catalogue entry with BIZ-08 on-hand count. Price, cost and stock are only what she types. No tax, profit claims or automatic stock changes.
type Kind = 'product' | 'service'
const kinds: readonly Kind[] = ['product', 'service']
const kindLabels: Record<Kind, string> = { product: 'Product', service: 'Service' }

function minorOf(text: string | undefined): number | null {
  if (!text || !/^-?\d+$/.test(text)) return null
  return Number(text)
}

export default function CatalogueEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, status, reload, save, remove, notify } = useStore()
  const existing = itemsIn(items, 'biz-product').find((i) => i.id === id)
  const [name, setName] = useState(existing?.name ?? '')
  const [kind, setKind] = useState<Kind>(existing?.status === 'service' ? 'service' : 'product')
  const [currency, setCurrency] = useState<CurrencyCode>(existing?.currency ?? 'NAD')
  const [price, setPrice] = useState(existing?.amountMinor != null ? (existing.amountMinor / 100).toFixed(2) : '')
  const savedCost = minorOf(existing?.fields.costMinor)
  const [cost, setCost] = useState(savedCost !== null ? (savedCost / 100).toFixed(2) : '')
  const [stock, setStock] = useState(existing?.quantity != null ? String(existing.quantity) : '')
  const [sku, setSku] = useState(existing?.fields.sku ?? '')
  const [photo, setPhoto] = useState(existing?.photo ?? '')
  const [hidden, setHidden] = useState(existing?.done ?? false)
  const [notes, setNotes] = useState(existing?.notes ?? '')

  const title = existing ? 'Edit catalogue entry' : 'New catalogue entry'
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
        <Stack.Screen options={{ title: 'Catalogue entry' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const priceParsed = price.trim() ? parseMoneyInput(price, currency) : null
  const costParsed = cost.trim() ? parseMoneyInput(cost, currency) : null
  const difference = priceParsed && costParsed ? priceParsed.amountMinor - costParsed.amountMinor : null

  return (
    <>
      <Stack.Screen options={{ title }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter a name.'
          if (price.trim() && (!priceParsed || priceParsed.amountMinor < 0)) return 'Enter the selling price as a number, like 120.00, or leave it empty.'
          if (cost.trim() && (!costParsed || costParsed.amountMinor < 0)) return 'Enter your cost as a number, like 80.00, or leave it empty.'
          const count = stock.trim()
          if (kind === 'product' && count && !/^\d{1,9}$/.test(count)) return 'Enter the number in stock as a whole number, like 12, or leave it empty.'
          const recordId = existing?.id ?? randomUUID()
          let stored = existing?.photo ?? ''
          if (photo !== stored) stored = photo ? keepFile(photo, recordId, 'items') : ''
          const base = existing ? { ...existing } : { ...blankItem('biz-product', currency) }
          const { id: _i, revision: _r, createdAt: _c, updatedAt: _u, ...data } = base as typeof base & { id?: string; revision?: number; createdAt?: string; updatedAt?: string }
          const fields = { ...data.fields }
          if (costParsed) fields.costMinor = String(costParsed.amountMinor)
          else delete fields.costMinor
          if (sku.trim()) fields.sku = sku.trim()
          else delete fields.sku
          await save(
            'item',
            {
              ...data,
              collection: 'biz-product',
              name: name.trim(),
              status: kind,
              amountMinor: priceParsed ? priceParsed.amountMinor : null,
              currency,
              quantity: kind === 'product' && count ? Number(count) : null,
              photo: stored,
              done: hidden,
              notes: notes.trim(),
              fields,
            },
            recordId,
          )
          if (existing?.photo && existing.photo !== stored) discardPhoto(existing.photo)
          goBack()
          notify('Catalogue entry saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('item', existing.id)
            discardPhoto(existing.photo)
            goBack()
            notify('Catalogue entry deleted')
          })
        }
        deleteLabel="Delete this entry?"
      >
        <Field label="Name">
          <Input value={name} onChangeText={setName} maxLength={80} autoFocus={!existing} placeholder="Name of what you sell" />
        </Field>
        <Choices label="Type" options={kinds} labels={kindLabels} value={kind} onChange={setKind} />
        <Choices label="Currency" options={currencies} value={currency} onChange={setCurrency} />
        <Pair>
          <Field label="Selling price" optional>
            <Input value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
          </Field>
          <Field label="Your cost per unit" optional>
            <Input value={cost} onChangeText={setCost} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
          </Field>
        </Pair>
        {difference !== null ? (
          <View style={{ gap: 2 }}>
            <Small>Price minus cost</Small>
            <Small>{formatMoney({ amountMinor: difference, currency })} per unit, from the two numbers you entered. Tax and other costs are not included.</Small>
          </View>
        ) : null}
        {kind === 'product' ? (
          <Field label="Number in stock" optional>
            <Input value={stock} onChangeText={setStock} keyboardType="number-pad" placeholder="0" maxLength={9} />
          </Field>
        ) : null}
        {kind === 'product' ? <Small>This number changes only when you change it here.</Small> : null}
        <Field label="Your own code" optional>
          <Input value={sku} onChangeText={setSku} maxLength={40} autoCapitalize="characters" autoCorrect={false} />
        </Field>
        <PhotoField label="Photo" value={photo} onChange={setPhoto} />
        <SwitchField label="Hide from my list" value={hidden} onChange={setHidden} detail="Hidden entries stay saved under Hidden." />
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
      </FormSheet>
    </>
  )
}
