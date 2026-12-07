import { router, type Href } from 'expo-router'
import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Icon } from '@/icons'
import { stripMeta } from '@/hooks'
import { amountText, type GroceryItem } from '@/model'
import { errorText, useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, Checkbox, Empty, ErrorState, LoadingState, Screen, SectionHead, Small } from '@/ui'

// Grocery checklist. Tick items off as you shop. Stock changes only when you put checked items away.
export default function Grocery() {
  const p = usePalette()
  const { groceryItems, status, reload, save, remove, notify } = useStore()
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')

  if (status.state === 'loading') return <Screen><LoadingState rows={4} /></Screen>
  if (status.state === 'error') return <Screen><ErrorState message={status.message} onRetry={reload} /></Screen>

  const byName = (a: GroceryItem, b: GroceryItem) => a.name.localeCompare(b.name)
  const toBuy = groceryItems.filter((item) => !item.done).sort(byName)
  const checked = groceryItems.filter((item) => item.done).sort(byName)

  async function toggle(item: GroceryItem) {
    setError('')
    try {
      await save('groceryItem', { ...stripMeta(item), done: !item.done }, item.id)
    } catch (cause) {
      setError(errorText(cause))
    }
  }

  async function removeChecked() {
    setError('')
    try {
      for (const item of checked) await remove('groceryItem', item.id)
      setConfirming(false)
      notify(`${checked.length === 1 ? 'Item' : 'Items'} removed from the list`)
    } catch (cause) {
      setError(errorText(cause))
    }
  }

  if (!groceryItems.length)
    return (
      <Screen>
        <Action icon="plus" onPress={() => router.push('/life/kitchen/grocery-item' as Href)}>
          Add item
        </Action>
        <Empty
          icon="bag"
          title="Nothing on your list"
          text="Add what you need, or add the ingredients of a recipe. Amounts join up when the units match."
        />
      </Screen>
    )

  return (
    <Screen>
      <Action icon="plus" onPress={() => router.push('/life/kitchen/grocery-item' as Href)}>
        Add item
      </Action>

      <View style={{ gap: space.m }}>
        <SectionHead title="To buy">
          <Small>{toBuy.length ? String(toBuy.length) : 'Done'}</Small>
        </SectionHead>
        {toBuy.length ? (
          <View style={[styles.group, { backgroundColor: p.surface }]}>
            {toBuy.map((item, index) => (
              <GroceryRow key={item.id} item={item} first={index === 0} onToggle={() => void toggle(item)} />
            ))}
          </View>
        ) : (
          <Small>Everything on the list is ticked off.</Small>
        )}
      </View>

      {checked.length ? (
        <View style={{ gap: space.m }}>
          <SectionHead title="Ticked off">
            <Small>{String(checked.length)}</Small>
          </SectionHead>
          <View style={[styles.group, { backgroundColor: p.surface }]}>
            {checked.map((item, index) => (
              <GroceryRow key={item.id} item={item} first={index === 0} onToggle={() => void toggle(item)} />
            ))}
          </View>
          <Action secondary icon="package" onPress={() => router.push('/life/kitchen/put-away' as Href)}>
            Put ticked items away
          </Action>
        </View>
      ) : null}

      {toBuy.length ? (
        <Action secondary icon="bell" onPress={() => router.push('/life/kitchen/shop-task' as Href)}>
          Set a shopping reminder
        </Action>
      ) : null}

      {checked.length ? (
        confirming ? (
          <View style={[styles.confirm, { backgroundColor: p.surface }]}>
            <Text style={{ color: p.ink, flex: 1, fontSize: 14 }}>
              {`Remove ${checked.length} ticked ${checked.length === 1 ? 'item' : 'items'} from the list? Your stock is not changed.`}
            </Text>
            <Pressable accessibilityRole="button" onPress={() => setConfirming(false)} style={styles.confirmButton}>
              <Text style={{ color: p.ink, fontWeight: '600' }}>Cancel</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => void removeChecked()} style={styles.confirmButton}>
              <Text style={{ color: p.danger, fontWeight: '600' }}>Remove</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable accessibilityRole="button" onPress={() => setConfirming(true)} style={{ minHeight: 44, justifyContent: 'center', alignItems: 'center' }}>
            <Text style={{ color: p.danger, fontWeight: '600', fontSize: 15 }}>Remove ticked items</Text>
          </Pressable>
        )
      ) : null}

      {error ? <Small style={{ color: p.danger }}>{error}</Small> : null}
    </Screen>
  )
}

function GroceryRow({ item, first, onToggle }: { item: GroceryItem; first: boolean; onToggle: () => void }) {
  const p = usePalette()
  const amount = amountText(item.quantity, item.unit)
  return (
    <View style={[styles.row, !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: p.line }]}>
      <Checkbox checked={item.done} onPress={onToggle} label={`${item.done ? 'Untick' : 'Tick off'} ${item.name}`} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={amount ? `${item.name}, ${amount}` : item.name}
        onPress={() => router.push(`/life/kitchen/grocery-item?id=${item.id}` as Href)}
        style={({ pressed }) => [styles.open, pressed && { backgroundColor: p.fill }]}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <Text numberOfLines={2} style={[type.rowTitle, { color: item.done ? p.muted : p.ink, textDecorationLine: item.done ? 'line-through' : 'none' }]}>
            {item.name}
          </Text>
          {amount ? <Small>{amount}</Small> : null}
        </View>
        <Icon name="right" size={17} color={p.muted} />
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  group: { borderRadius: 24, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s, paddingLeft: space.s, paddingRight: space.l, minHeight: 56 },
  open: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 56, paddingVertical: space.s },
  confirm: { flexDirection: 'row', alignItems: 'center', gap: space.s, padding: space.l, borderRadius: 24 },
  confirmButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: space.s },
})
