import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { goBack, stripMeta } from '@/hooks'
import {
  addAmounts,
  ingredientUnits,
  isStockLocation,
  sameThing,
  stockLocations,
  stockLocationLabels,
  toStockUnit,
  type StockItem,
  type StockLocation,
} from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import {
  Action,
  Choices,
  DateField,
  ErrorState,
  Field,
  FormSheet,
  Input,
  LoadingState,
  NotFoundState,
  Screen,
  Segmented,
  Small,
} from '@/ui'

// Add or edit something in the fridge or pantry. Use-by dates are the ones you type from the label.
export default function StockItemForm() {
  const params = useLocalSearchParams<{ id?: string; location?: string }>()
  const { stockItems, status, reload } = useStore()
  if (status.state === 'loading') return <Screen><LoadingState rows={3} /></Screen>
  if (status.state === 'error') return <Screen><ErrorState message={status.message} onRetry={reload} /></Screen>
  const item = params.id ? stockItems.find((s) => s.id === params.id) : undefined
  if (params.id && !item)
    return (
      <Screen>
        <NotFoundState what="item" onBack={goBack} />
      </Screen>
    )
  const start: StockLocation = item?.location ?? (isStockLocation(params.location) ? params.location : 'fridge')
  return <StockForm item={item} start={start} />
}

type Unit = (typeof ingredientUnits)[number]

function StockForm({ item, start }: { item?: StockItem; start: StockLocation }) {
  const p = usePalette()
  const { stockItems, save, remove, notify } = useStore()
  const [name, setName] = useState(item?.name ?? '')
  const [location, setLocation] = useState<StockLocation>(start)
  const [quantity, setQuantity] = useState(item?.quantity === null || item?.quantity === undefined ? '' : String(item.quantity))
  const [unit, setUnit] = useState<Unit | ''>((item?.unit as Unit | undefined) ?? '')
  const [useBy, setUseBy] = useState(item?.useBy ?? '')
  const [notes, setNotes] = useState(item?.notes ?? '')

  return (
    <>
      <Stack.Screen options={{ title: item ? 'Edit item' : 'New item' }} />
      <FormSheet
        submit={item ? 'Save item' : 'Add to stock'}
        onSubmit={async () => {
          const label = name.trim()
          if (!label) return 'Enter what it is.'
          const amount = quantity.trim() ? Number(quantity.trim().replace(',', '.')) : null
          if (amount !== null && (!Number.isFinite(amount) || amount <= 0)) return 'The amount needs to be a number above 0.'
          const stored = toStockUnit(amount, unit)
          const clash = stockItems.some(
            (s) => s.id !== item?.id && s.location === location && sameThing(s, { name: label, unit: stored.unit }),
          )
          if (clash) return `${label} is already in the ${stockLocationLabels[location].toLowerCase()}. Change that item instead.`

          const hit = item ? undefined : stockItems.find((s) => s.location === location && sameThing(s, { name: label, unit: stored.unit }))
          if (hit) {
            await save(
              'stockItem',
              { ...stripMeta(hit), quantity: addAmounts(hit.quantity, stored.quantity), useBy: hit.useBy || useBy },
              hit.id,
            )
            goBack()
            notify(`Added to the ${label} already there`)
            return
          }
          await save(
            'stockItem',
            { name: label, location, quantity: stored.quantity, unit: stored.unit, useBy, notes: notes.trim() },
            item?.id,
          )
          goBack()
          notify(item ? 'Item saved' : 'Added to stock')
        }}
        onDelete={
          item &&
          (async () => {
            await remove('stockItem', item.id)
            goBack()
            notify('Item removed')
          })
        }
        deleteLabel="Remove this item from your stock?"
        extra={
          item && item.quantity !== null ? (
            <Action secondary onPress={() => router.push(`/life/kitchen/stock-use?id=${item.id}` as Href)}>
              Use some
            </Action>
          ) : null
        }
      >
        <Field label="What it is">
          <Input value={name} onChangeText={setName} placeholder="Greek yoghurt" maxLength={80} autoFocus={!item} />
        </Field>
        <View style={{ gap: space.s }}>
          <Text style={[type.label, { color: p.ink }]}>Kept in</Text>
          <Segmented
            label="Kept in"
            options={stockLocations.map((value) => ({ value, label: stockLocationLabels[value] }))}
            value={location}
            onChange={setLocation}
          />
        </View>
        <Field label="Amount" optional>
          <Input value={quantity} onChangeText={setQuantity} placeholder="2" keyboardType="decimal-pad" maxLength={8} style={{ width: 120 }} />
        </Field>
        <Choices label="Unit" options={ingredientUnits} value={unit} onChange={setUnit} optional />
        <DateField label="Use-by date from the label" value={useBy} onChange={setUseBy} optional />
        <Small>Only a reminder to check. Look at the food itself before you eat it.</Small>
        <Field label="Note" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={200} />
        </Field>
      </FormSheet>
    </>
  )
}
