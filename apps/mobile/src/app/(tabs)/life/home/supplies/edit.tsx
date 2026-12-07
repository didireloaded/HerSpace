import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { goBack, stripMeta } from '@/hooks'
import { blankItem, itemsIn } from '@/model'
import { useStore } from '@/store'
import { Choices, ErrorState, Field, FormSheet, Input, LoadingState, Pair, Screen, Small } from '@/ui'

const categories = ['Cleaning', 'Laundry', 'Bathroom', 'Paper', 'Other'] as const
type Category = (typeof categories)[number]

// HOME-07 supply editor. Only what she types is stored. Nothing is ordered or added to a shopping list.
export default function SupplyForm() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, status, reload, save, remove, notify } = useStore()
  const existing = itemsIn(items, 'supply').find((i) => i.id === id)
  const [name, setName] = useState(existing?.name ?? '')
  const [category, setCategory] = useState<Category | ''>(categories.find((c) => c === existing?.status) ?? '')
  const [quantity, setQuantity] = useState(existing?.quantity != null ? String(existing.quantity) : '')
  const [unit, setUnit] = useState(existing?.unit ?? '')
  const [lowAt, setLowAt] = useState(existing?.fields.lowAt ?? '')
  const [place, setPlace] = useState(existing?.fields.place ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')

  const title = existing ? 'Edit supply' : 'New supply'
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
        <Stack.Screen options={{ title: 'Supply' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  return (
    <>
      <Stack.Screen options={{ title }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter a name.'
          const qty = quantity.trim()
          const low = lowAt.trim()
          if (qty && !/^\d{1,6}$/.test(qty)) return 'Enter how many you have as a whole number, like 3.'
          if (low && !/^\d{1,6}$/.test(low)) return 'Enter the low mark as a whole number, like 1, or leave it empty.'
          const base = existing ? stripMeta(existing) : blankItem('supply')
          await save(
            'item',
            {
              ...base,
              name: name.trim(),
              status: category,
              quantity: qty ? Number(qty) : 0,
              unit: unit.trim(),
              notes: notes.trim(),
              fields: { ...base.fields, lowAt: low, place: place.trim() },
            },
            existing?.id,
          )
          goBack()
          notify('Supply saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('item', existing.id)
            goBack()
            notify('Supply removed')
          })
        }
        deleteLabel="Remove this supply?"
      >
        <Field label="Name">
          <Input value={name} onChangeText={setName} maxLength={80} autoFocus={!existing} placeholder="Washing-up liquid" />
        </Field>
        <Choices label="Category" optional options={categories} value={category} onChange={(c) => setCategory(c === category ? '' : c)} />
        <Pair>
          <Field label="How many">
            <Input value={quantity} onChangeText={setQuantity} keyboardType="number-pad" maxLength={6} placeholder="0" />
          </Field>
          <Field label="Unit" optional>
            <Input value={unit} onChangeText={setUnit} maxLength={20} placeholder="bottles" />
          </Field>
        </Pair>
        <Field label="Low mark" optional>
          <Input value={lowAt} onChangeText={setLowAt} keyboardType="number-pad" maxLength={6} placeholder="1" />
        </Field>
        <Small>It is tagged as running low when the count is at or below this number. Counts only change when you tap.</Small>
        <Field label="Where it is kept" optional>
          <Input value={place} onChangeText={setPlace} maxLength={80} placeholder="Cupboard under the sink" />
        </Field>
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
      </FormSheet>
    </>
  )
}
