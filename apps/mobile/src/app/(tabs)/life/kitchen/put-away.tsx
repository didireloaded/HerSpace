import { useState } from 'react'
import { Text, View } from 'react-native'
import { goBack, stripMeta } from '@/hooks'
import { addAmounts, amountText, sameThing, stockLocations, stockLocationLabels, type GroceryItem, type StockLocation } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Checkbox, Empty, ErrorState, FormSheet, LoadingState, Notice, Screen, Segmented, Small } from '@/ui'

// Moves ticked grocery items into fridge or pantry stock. Only runs after you confirm.
export default function PutAway() {
  const { groceryItems, status, reload } = useStore()
  if (status.state === 'loading') return <Screen><LoadingState rows={3} /></Screen>
  if (status.state === 'error') return <Screen><ErrorState message={status.message} onRetry={reload} /></Screen>
  const checked = groceryItems.filter((item) => item.done).sort((a, b) => a.name.localeCompare(b.name))
  if (!checked.length)
    return (
      <Screen>
        <Empty
          icon="package"
          title="Nothing ticked off"
          text="Tick items off on the grocery list when you have bought them. Then put them away here."
        />
      </Screen>
    )
  return <PutAwayForm items={checked} />
}

function PutAwayForm({ items }: { items: GroceryItem[] }) {
  const p = usePalette()
  const { stockItems, save, remove, notify } = useStore()
  const [location, setLocation] = useState<StockLocation>('pantry')
  const [off, setOff] = useState<Record<string, true>>({})
  const picked = items.filter((item) => !off[item.id])

  return (
    <FormSheet
      submit={picked.length ? `Put ${picked.length} ${picked.length === 1 ? 'item' : 'items'} away` : 'Put away'}
      onSubmit={async () => {
        if (!picked.length) return 'Choose at least one item.'
        for (const item of picked) {
          const hit = stockItems.find((s) => s.location === location && sameThing(s, item))
          if (hit) {
            await save('stockItem', { ...stripMeta(hit), quantity: addAmounts(hit.quantity, item.quantity) }, hit.id)
          } else {
            await save('stockItem', { name: item.name, location, quantity: item.quantity, unit: item.unit, useBy: '', notes: '' })
          }
          await remove('groceryItem', item.id)
        }
        goBack()
        notify(`${picked.length} ${picked.length === 1 ? 'item' : 'items'} put away`)
      }}
    >
      <Notice title="Stock changes only when you confirm">Each item moves from the list into stock. Add use-by dates from the item later.</Notice>

      <View style={{ gap: space.s }}>
        <Text style={[type.label, { color: p.ink }]}>Put away in</Text>
        <Segmented
          label="Put away in"
          options={stockLocations.map((value) => ({ value, label: stockLocationLabels[value] }))}
          value={location}
          onChange={setLocation}
        />
      </View>

      <View style={{ gap: space.s }}>
        {items.map((item) => {
          const on = !off[item.id]
          const amount = amountText(item.quantity, item.unit)
          return (
            <View key={item.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.s, minHeight: 52 }}>
              <Checkbox
                checked={on}
                label={`${on ? 'Leave out' : 'Put away'} ${item.name}`}
                onPress={() =>
                  setOff((current) => {
                    const next = { ...current }
                    if (next[item.id]) delete next[item.id]
                    else next[item.id] = true
                    return next
                  })
                }
              />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[type.rowTitle, { color: on ? p.ink : p.muted }]}>{item.name}</Text>
                {amount ? <Small>{amount}</Small> : null}
              </View>
            </View>
          )
        })}
      </View>
    </FormSheet>
  )
}
