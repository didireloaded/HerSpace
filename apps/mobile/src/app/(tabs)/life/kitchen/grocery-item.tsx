import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { goBack, stripMeta } from '@/hooks'
import { groceryChanges, sameThing, toStockUnit, type GroceryItem } from '@/model'
import { useStore } from '@/store'
import { ErrorState, Field, FormSheet, Input, LoadingState, NotFoundState, Screen, Small } from '@/ui'

// Add or edit one line on the grocery list. An item that is already on the list gets its amount added to, not a copy.
export default function GroceryItemForm() {
  const params = useLocalSearchParams<{ id?: string }>()
  const { groceryItems, status, reload } = useStore()
  if (status.state === 'loading') return <Screen><LoadingState rows={3} /></Screen>
  if (status.state === 'error') return <Screen><ErrorState message={status.message} onRetry={reload} /></Screen>
  const item = params.id ? groceryItems.find((g) => g.id === params.id) : undefined
  if (params.id && !item)
    return (
      <Screen>
        <NotFoundState what="item" onBack={goBack} />
      </Screen>
    )
  return <GroceryForm item={item} />
}

function GroceryForm({ item }: { item?: GroceryItem }) {
  const { groceryItems, save, remove, notify } = useStore()
  const [name, setName] = useState(item?.name ?? '')
  const [quantity, setQuantity] = useState(item?.quantity === null || item?.quantity === undefined ? '' : String(item.quantity))
  const [unit, setUnit] = useState(item?.unit ?? '')
  const [notes, setNotes] = useState(item?.notes ?? '')

  function readAmount(): number | null | string {
    const amount = quantity.trim()
    if (!amount) return null
    const value = Number(amount.replace(',', '.'))
    return Number.isFinite(value) && value > 0 ? value : 'The amount needs to be a number above 0.'
  }

  return (
    <>
      <Stack.Screen options={{ title: item ? 'Edit item' : 'New item' }} />
      <FormSheet
        submit={item ? 'Save item' : 'Add to list'}
        onSubmit={async () => {
          const label = name.trim()
          if (!label) return 'Enter what you need to buy.'
          const amount = readAmount()
          if (typeof amount === 'string') return amount

          if (item) {
            const clash = groceryItems.some((g) => g.id !== item.id && sameThing(g, { name: label, unit: toStockUnit(amount, unit).unit }))
            if (clash) return `${label} is already on your list. Change that line instead.`
            const stored = toStockUnit(amount, unit)
            await save(
              'groceryItem',
              { name: label, quantity: stored.quantity, unit: stored.unit, done: item.done, notes: notes.trim() },
              item.id,
            )
            goBack()
            notify('Item saved')
            return
          }

          // A new line that matches one already on the list adds to that line instead of making a copy.
          const { updates, creates } = groceryChanges(groceryItems, [{ name: label, quantity: amount, unit }])
          const hit = updates[0] ? groceryItems.find((g) => g.id === updates[0]!.id) : undefined
          if (updates[0] && hit) {
            await save('groceryItem', { ...stripMeta(hit), quantity: updates[0].quantity, done: false }, hit.id)
            goBack()
            notify(`Added to ${hit.name} on the list`)
            return
          }
          const created = creates[0]!
          await save('groceryItem', { name: created.name, quantity: created.quantity, unit: created.unit, done: false, notes: notes.trim() })
          goBack()
          notify('Added to the list')
        }}
        onDelete={
          item &&
          (async () => {
            await remove('groceryItem', item.id)
            goBack()
            notify('Item removed from the list')
          })
        }
        deleteLabel="Remove this item from the list? Your stock is not changed."
      >
        <Field label="What to buy">
          <Input value={name} onChangeText={setName} placeholder="Eggs" maxLength={80} autoFocus={!item} />
        </Field>
        <Field label="Amount" optional>
          <Input value={quantity} onChangeText={setQuantity} placeholder="6" keyboardType="decimal-pad" maxLength={8} style={{ width: 120 }} />
        </Field>
        <Field label="Unit" optional>
          <Input
            value={unit}
            onChangeText={setUnit}
            placeholder="g, kg, ml, l, pcs"
            autoCapitalize="none"
            maxLength={12}
            style={{ width: 180 }}
          />
        </Field>
        <Small>Kilograms and litres are kept as grams and millilitres, so they add up with other amounts.</Small>
        <Field label="Note" optional>
          <Input value={notes} onChangeText={setNotes} placeholder="Free range" maxLength={200} />
        </Field>
      </FormSheet>
    </>
  )
}
