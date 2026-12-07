import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { stripMeta } from '@/hooks'
import { StatusChip, Tag } from '@/kit'
import { itemsIn, type Item } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, IconButton, ListGroup, LoadingState, Row, Screen, Small } from '@/ui'

// HOME-07 Household supply tracker. Counts change only when she taps. Nothing is ordered or added to a shopping list.
export default function Supplies() {
  const p = usePalette()
  const { status, reload, items, save, notify } = useStore()
  const [lowOnly, setLowOnly] = useState(false)

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Supplies' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Supplies' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const all = itemsIn(items, 'supply').slice().sort((a, b) => a.name.localeCompare(b.name))
  const low = all.filter(isLow)
  const list = lowOnly ? low : all

  const change = async (item: Item, delta: number) => {
    const next = Math.max(0, (item.quantity ?? 0) + delta)
    if (next === (item.quantity ?? 0)) return
    try {
      await save('item', { ...stripMeta(item), quantity: next }, item.id)
    } catch {
      notify('Could not save the count')
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Supplies' }} />
      <View style={{ flexDirection: 'row', gap: space.s }}>
        <StatusChip label="All" count={all.length} selected={!lowOnly} onPress={() => setLowOnly(false)} />
        <StatusChip label="Running low" count={low.length} selected={lowOnly} onPress={() => setLowOnly(true)} />
      </View>

      <Action icon="plus" onPress={() => router.push('/life/home/supplies/edit' as Href)}>
        Add supply
      </Action>

      {list.length ? (
        <ListGroup>
          {list.map((item, i) => (
            <Row
              key={item.id}
              first={i === 0}
              icon="package"
              title={item.name || 'Untitled supply'}
              subtitle={subtitle(item)}
              onPress={() => router.push(`/life/home/supplies/edit?id=${item.id}` as Href)}
              right={
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  {isLow(item) ? <Tag label="Running low" /> : null}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`One less ${item.name || 'supply'}`}
                    accessibilityState={{ disabled: (item.quantity ?? 0) <= 0 }}
                    disabled={(item.quantity ?? 0) <= 0}
                    onPress={() => change(item, -1)}
                    style={({ pressed }) => ({ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: (item.quantity ?? 0) <= 0 ? 0.35 : pressed ? 0.5 : 1 })}
                  >
                    <Text style={{ fontSize: 26, lineHeight: 30, color: p.accent }}>{'−'}</Text>
                  </Pressable>
                  <IconButton icon="plus" label={`One more ${item.name || 'supply'}`} onPress={() => change(item, 1)} />
                </View>
              }
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{lowOnly ? 'Nothing running low' : 'No supplies yet'}</Text>
          <Small>
            {lowOnly
              ? 'Supplies at or below the low mark you set show up here.'
              : 'Add cleaning products, toiletries, bulbs and similar, with how many you have. Nothing is filled in for you, and nothing is ordered or added to a shopping list.'}
          </Small>
        </View>
      )}
    </Screen>
  )
}

function lowMark(item: Item) {
  const raw = item.fields.lowAt
  if (!raw || !/^\d+$/.test(raw)) return null
  return Number(raw)
}

function isLow(item: Item) {
  const mark = lowMark(item)
  return mark !== null && (item.quantity ?? 0) <= mark
}

function subtitle(item: Item) {
  const left = `${item.quantity ?? 0}${item.unit ? ` ${item.unit}` : ''} left`
  return [left, item.status, item.fields.place].filter(Boolean).join(' · ')
}
