import { router, type Href } from 'expo-router'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Icon } from '@/icons'
import { Tag } from '@/kit'
import { amountText, stockLocations, stockLocationLabels, useByText, isUseSoon, todayKey, type StockItem, type StockLocation } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, Empty, ErrorState, LoadingState, Screen, Segmented, Small } from '@/ui'

// Fridge and pantry. Items change only through the item form or when you confirm a use.
export default function Stock() {
  const { stockItems, status, reload } = useStore()
  const [location, setLocation] = useState<StockLocation>('fridge')
  const today = todayKey()

  if (status.state === 'loading') return <Screen><LoadingState rows={3} /></Screen>
  if (status.state === 'error') return <Screen><ErrorState message={status.message} onRetry={reload} /></Screen>

  const items = stockItems
    .filter((item) => item.location === location)
    .sort((a, b) => (a.useBy || '9999').localeCompare(b.useBy || '9999') || a.name.localeCompare(b.name))

  return (
    <Screen>
      <Segmented
        label="Where it is kept"
        options={stockLocations.map((value) => ({ value, label: stockLocationLabels[value] }))}
        value={location}
        onChange={setLocation}
      />

      <Action icon="plus" onPress={() => router.push(`/life/kitchen/stock-item?location=${location}` as Href)}>
        {`Add to ${stockLocationLabels[location].toLowerCase()}`}
      </Action>

      <Small>Use-by dates are the ones you typed from labels. They are a reminder to check, not a food safety guarantee.</Small>

      {items.length ? (
        <View style={{ gap: space.m }}>
          {items.map((item) => (
            <StockRow key={item.id} item={item} today={today} />
          ))}
        </View>
      ) : (
        <Empty
          icon="package"
          title={`Nothing in the ${stockLocationLabels[location].toLowerCase()} yet`}
          text="Add what you have at home. Nothing is taken out until you confirm a use."
        />
      )}
    </Screen>
  )
}

function StockRow({ item, today }: { item: StockItem; today: string }) {
  const p = usePalette()
  const amount = amountText(item.quantity, item.unit)
  const soon = isUseSoon(item.useBy, today)
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[item.name, amount, useByText(item.useBy, today)].filter(Boolean).join(', ')}
      onPress={() => router.push(`/life/kitchen/stock-item?id=${item.id}` as Href)}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.m,
        minHeight: 64,
        padding: space.l,
        borderRadius: 24,
        backgroundColor: pressed ? p.fill : p.surface,
      })}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text numberOfLines={2} style={[type.rowTitle, { color: p.ink }]}>
          {item.name}
        </Text>
        <Small>{[amount || 'No amount entered', useByText(item.useBy, today)].join('  ·  ')}</Small>
      </View>
      {soon ? <Tag label="Use soon" /> : null}
      <Icon name="right" size={18} color={p.muted} />
    </Pressable>
  )
}
