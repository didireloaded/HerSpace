import { formatMoney, parseMoneyInput, type CurrencyCode } from '@her-space/domain'
import { randomUUID } from 'expo-crypto'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { goBack, stripMeta } from '@/hooks'
import { discardPhoto, keepFile } from '@/media'
import { blankItem, currencies, isDateKey, itemsIn } from '@/model'
import { PhotoField } from '@/photo-field'
import { useStore } from '@/store'
import { space } from '@/theme'
import { Chip, Choices, DateField, ErrorState, Field, FormSheet, Input, LoadingState, Pair, Screen, Small } from '@/ui'

const kinds = ['Furniture', 'Appliance', 'Electronics', 'Other'] as const

// HOME-04 inventory item editor. The price is what she paid, never an estimate or current worth. Warranty dates live on the purchases screen. No card numbers or passwords.
export default function InventoryEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, status, reload, save, remove, notify } = useStore()
  const existing = itemsIn(items, 'home').find((i) => i.id === id)
  const [name, setName] = useState(existing?.name ?? '')
  const [kind, setKind] = useState<(typeof kinds)[number] | ''>(kinds.find((k) => k === existing?.status) ?? '')
  const [room, setRoom] = useState(existing?.fields.room ?? '')
  const [brand, setBrand] = useState(existing?.fields.brand ?? '')
  const [model, setModel] = useState(existing?.fields.model ?? '')
  const [serial, setSerial] = useState(existing?.fields.serial ?? '')
  const [date, setDate] = useState(existing?.date ?? '')
  const [currency, setCurrency] = useState<CurrencyCode>(existing?.currency ?? 'NAD')
  const [price, setPrice] = useState(existing?.amountMinor != null ? (existing.amountMinor / 100).toFixed(2) : '')
  const [photo, setPhoto] = useState(existing?.photo ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')

  const title = existing ? 'Edit item' : 'Add item'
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
        <Stack.Screen options={{ title: 'Item' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  const usedRooms = [...new Set(itemsIn(items, 'home').map((i) => (i.fields.room ?? '').trim()).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b),
  )
  const parsed = price.trim() ? parseMoneyInput(price, currency) : null

  return (
    <>
      <Stack.Screen options={{ title }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter a name.'
          if (price.trim() && (!parsed || parsed.amountMinor < 0)) return 'Enter the price as a number, like 1200.00, or leave it empty.'
          if (date && !isDateKey(date)) return 'Pick a valid date or clear it.'
          const recordId = existing?.id ?? randomUUID()
          let stored = existing?.photo ?? ''
          if (photo !== stored) stored = photo ? keepFile(photo, recordId, 'items') : ''
          const base = existing ? stripMeta(existing) : blankItem('home', currency)
          await save(
            'item',
            {
              ...base,
              name: name.trim(),
              status: kind,
              date,
              amountMinor: parsed ? parsed.amountMinor : null,
              currency,
              photo: stored,
              notes: notes.trim(),
              fields: { ...base.fields, room: room.trim(), brand: brand.trim(), model: model.trim(), serial: serial.trim() },
            },
            recordId,
          )
          if (existing?.photo && existing.photo !== stored) discardPhoto(existing.photo)
          goBack()
          notify('Item saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('item', existing.id)
            discardPhoto(existing.photo)
            goBack()
            notify('Item removed')
          })
        }
        deleteLabel="Remove this item?"
      >
        <Field label="Name">
          <Input value={name} onChangeText={setName} maxLength={80} autoFocus={!existing} placeholder="Washing machine" />
        </Field>
        <Choices label="Type" optional options={kinds} value={kind} onChange={(k) => setKind(k === kind ? '' : k)} />
        <Field label="Room" optional>
          <Input value={room} onChangeText={setRoom} maxLength={60} placeholder="Kitchen" />
        </Field>
        {usedRooms.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
            {usedRooms.map((r) => (
              <Chip key={r} label={r} selected={room.trim() === r} onPress={() => setRoom(r)} />
            ))}
          </View>
        ) : null}
        <Pair>
          <Field label="Brand" optional>
            <Input value={brand} onChangeText={setBrand} maxLength={60} />
          </Field>
          <Field label="Model" optional>
            <Input value={model} onChangeText={setModel} maxLength={60} autoCapitalize="characters" autoCorrect={false} />
          </Field>
        </Pair>
        <Field label="Serial number" optional>
          <Input value={serial} onChangeText={setSerial} maxLength={80} autoCapitalize="characters" autoCorrect={false} />
        </Field>
        <DateField label="Date bought" value={date} onChange={setDate} optional />
        <Pair>
          <Field label="Price paid" optional>
            <Input value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
          </Field>
          <View style={{ flex: 1 }}>
            <Choices label="Currency" options={currencies} value={currency} onChange={setCurrency} />
          </View>
        </Pair>
        {parsed ? <Small>{formatMoney(parsed)}</Small> : null}
        <Small>Enter what you paid, not what it is worth now. Warranty dates go on the purchases screen.</Small>
        <PhotoField label="Photo" value={photo} onChange={setPhoto} />
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
        <Small>Serial numbers are fine here. Do not store card numbers or passwords.</Small>
      </FormSheet>
    </>
  )
}
