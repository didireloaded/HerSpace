import { router, Stack, type Href } from 'expo-router'
import { Text, View } from 'react-native'
import { groupByCurrency, priceText, pricesOf, productCollection } from '@/features/price-compare'
import { isDateKey, itemsIn, longDate } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, Row, Screen, Small } from '@/ui'

// SHOP-03 price comparison. Every price is one you typed with the date you saw it. Nothing is fetched, tracked or updated.
export default function Prices() {
  const p = usePalette()
  const { items, status, reload } = useStore()

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Price comparison' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Price comparison' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const products = itemsIn(items, productCollection).slice().sort((a, b) => a.name.localeCompare(b.name))

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Price comparison' }} />
      <Small>Lowest means the lowest of the prices you recorded. Nothing is looked up or updated for you.</Small>
      <Action icon="plus" onPress={() => router.push('/life/money/prices/edit' as Href)}>
        Add product
      </Action>

      {products.length ? (
        <ListGroup>
          {products.map((product, i) => {
            const groups = groupByCurrency(pricesOf(items, product.id))
            const subtitle = groups.length
              ? groups
                  .map((g) => {
                    const low = g.prices[0]
                    const when = isDateKey(low.date) ? `, seen ${longDate(low.date)}` : ''
                    return `Lowest ${priceText(low)} at ${low.name}${when}`
                  })
                  .join('\n')
              : 'No prices entered yet'
            return (
              <Row
                key={product.id}
                first={i === 0}
                icon="tag"
                title={product.name || 'Untitled product'}
                subtitle={subtitle}
                onPress={() => router.push(`/life/money/prices/${product.id}` as Href)}
              />
            )
          })}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>No products yet</Text>
          <Small>Add something you are comparing, then type in the prices you saw at each shop. Nothing is filled in for you.</Small>
        </View>
      )}
    </Screen>
  )
}
