import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { fitNotes, garmentTypes, knownBrands, sizeCollection, type FitNote, type GarmentType } from '@/features/sizes'
import { goBack, stripMeta } from '@/hooks'
import { blankItem, isDateKey, itemsIn } from '@/model'
import { useStore } from '@/store'
import { space } from '@/theme'
import { Choices, Chip, DateField, ErrorState, Field, FieldLabel, FormSheet, Input, LoadingState, Screen, Small } from '@/ui'

// SHOP-09 size entry editor. Free text from the label and how it fitted; no measurements, advice or conversions.
export default function SizeEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, status, reload, save, remove, notify } = useStore()
  const existing = itemsIn(items, sizeCollection).find((i) => i.id === id)
  const [brand, setBrand] = useState(existing?.name ?? '')
  const [garment, setGarment] = useState<GarmentType | ''>((garmentTypes as readonly string[]).includes(existing?.status ?? '') ? (existing!.status as GarmentType) : '')
  const [size, setSize] = useState(existing?.fields.size ?? '')
  const [fit, setFit] = useState<FitNote | ''>((fitNotes as readonly string[]).includes(existing?.fields.fit ?? '') ? (existing!.fields.fit as FitNote) : '')
  const [date, setDate] = useState(existing?.date ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const title = existing ? 'Edit size' : 'Add a size'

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

  const brands = knownBrands(itemsIn(items, sizeCollection))

  return (
    <>
      <Stack.Screen options={{ title }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!brand.trim()) return 'Enter a brand.'
          if (!size.trim()) return 'Enter the size as it is written on the label.'
          if (date && !isDateKey(date)) return 'Pick a valid date or clear it.'
          const data = existing ? stripMeta(existing) : blankItem(sizeCollection)
          await save(
            'item',
            {
              ...data,
              name: brand.trim(),
              status: garment,
              date,
              notes: notes.trim(),
              fields: { ...data.fields, size: size.trim(), fit },
            },
            existing?.id,
          )
          goBack()
          notify('Size saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('item', existing.id)
            goBack()
            notify('Size removed')
          })
        }
        deleteLabel="Remove this size?"
      >
        <Field label="Brand">
          <Input value={brand} onChangeText={setBrand} maxLength={60} autoFocus={!existing} placeholder="Brand name" />
        </Field>
        {brands.length > 0 && (
          <View style={{ gap: space.s }}>
            <FieldLabel label="Brands you have entered" optional />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
              {brands.map((b) => (
                <Chip key={b} label={b} selected={brand.trim().toLowerCase() === b.toLowerCase()} onPress={() => setBrand(b)} />
              ))}
            </View>
          </View>
        )}
        <Choices label="Garment type" optional options={garmentTypes} value={garment} onChange={(g) => setGarment(g === garment ? '' : g)} />
        <Field label="Size on the label">
          <Input value={size} onChangeText={setSize} maxLength={20} autoCapitalize="characters" autoCorrect={false} placeholder="M, 10, 38" />
        </Field>
        <Choices label="How it fitted" optional options={fitNotes} value={fit} onChange={(f) => setFit(f === fit ? '' : f)} />
        <DateField label="Date" value={date} onChange={setDate} optional />
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={300} multiline />
        </Field>
        <Small>Keep it to what the label says. No measurements are stored here.</Small>
      </FormSheet>
    </>
  )
}
