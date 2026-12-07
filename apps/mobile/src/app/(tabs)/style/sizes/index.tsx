import { router, Stack, type Href } from 'expo-router'
import { useMemo, useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { garmentTypes, groupByBrand, sizeCollection, type GarmentType } from '@/features/sizes'
import { itemsIn } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, Chip, Empty, ErrorState, ListGroup, LoadingState, Row, Screen, SearchField, Small } from '@/ui'

// SHOP-09 Size history by brand. A reference of what she found fitted; no sizes are suggested, converted or looked up.
export default function Sizes() {
  const p = usePalette()
  const { status, reload, items } = useStore()
  const [query, setQuery] = useState('')
  const [garment, setGarment] = useState<GarmentType | ''>('')
  const all = useMemo(() => itemsIn(items, sizeCollection), [items])
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase()
    return groupByBrand(all.filter((i) => (!garment || i.status === garment) && (!q || i.name.toLowerCase().includes(q))))
  }, [all, query, garment])

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Sizes' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Sizes' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const filtering = !!query.trim() || !!garment

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Sizes' }} />
      <Small>The sizes you found, by brand. Nothing is suggested or converted, and it stays on this device.</Small>
      <Action icon="plus" onPress={() => router.push('/style/sizes/edit' as Href)}>
        Add a size
      </Action>
      {all.length > 0 && (
        <>
          <SearchField value={query} onChangeText={setQuery} placeholder="Search brands" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.s }}>
            <Chip label="All" selected={!garment} onPress={() => setGarment('')} />
            {garmentTypes.map((g) => (
              <Chip key={g} label={g} selected={garment === g} onPress={() => setGarment(garment === g ? '' : g)} />
            ))}
          </ScrollView>
        </>
      )}
      {groups.length ? (
        groups.map((g) => (
          <View key={g.key} style={{ gap: space.s }}>
            <Text accessibilityRole="header" style={[type.rowTitle, { color: p.ink }]}>
              {g.brand}
            </Text>
            <ListGroup>
              {g.entries.map((e) => (
                <Row
                  key={e.id}
                  icon="shirt"
                  title={[e.status || 'Other', e.fields.size ? `size ${e.fields.size}` : ''].filter(Boolean).join(' · ')}
                  subtitle={[e.fields.fit, e.notes.trim()].filter(Boolean).join(' · ') || undefined}
                  onPress={() => router.push(`/style/sizes/edit?id=${e.id}` as Href)}
                />
              ))}
            </ListGroup>
          </View>
        ))
      ) : (
        <Empty
          icon="shirt"
          title={filtering ? 'No matching sizes' : 'No sizes saved yet'}
          text={filtering ? 'Try another brand or garment type.' : 'Add a brand, the garment, the size on the label and how it fitted. Nothing is filled in for you.'}
        />
      )}
    </Screen>
  )
}
