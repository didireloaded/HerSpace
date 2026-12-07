import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { Text, View } from 'react-native'
import { groupByCurrency, priceText, pricesOf, productCollection, seenText } from '@/features/price-compare'
import { itemsIn } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, NotFoundState, Row, Screen, SectionHead, Small, TextAction } from '@/ui'

// SHOP-03 product prices. Lists only the prices you typed, lowest first within each currency. Nothing is fetched or tracked.
export default function ProductPrices() {
  const p = usePalette()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { items, status, reload } = useStore()

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Product' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Product' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const product = itemsIn(items, productCollection).find((i) => i.id === id)
  if (!product)
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Product' }} />
        <NotFoundState what="product" onBack={() => router.back()} />
      </Screen>
    )

  const prices = pricesOf(items, product.id)
  const groups = groupByCurrency(prices)
  const manyCurrencies = groups.length > 1

  return (
    <Screen>
      <Stack.Screen options={{ title: product.name || 'Product' }} />
      <View style={{ gap: space.xs }}>
        <Text style={[type.cardTitle, { color: p.ink }]}>{product.name}</Text>
        {product.notes ? <Small>{product.notes}</Small> : null}
      </View>
      <Small>
        Lowest means the lowest of the prices you recorded.
        {manyCurrencies ? ' Prices in different currencies are listed separately and not compared.' : ''}
      </Small>
      <Action icon="plus" onPress={() => router.push(`/life/money/prices/price?product=${product.id}` as Href)}>
        Add price
      </Action>
      <TextAction onPress={() => router.push(`/life/money/prices/edit?id=${product.id}` as Href)}>Edit product</TextAction>

      {groups.length ? (
        groups.map((g) => (
          <View key={g.currency} style={{ gap: space.s }}>
            <SectionHead title={manyCurrencies ? `Prices in ${g.currency}` : 'Prices'} />
            <ListGroup>
              {g.prices.map((price, i) => (
                <Row
                  key={price.id}
                  first={i === 0}
                  icon="tag"
                  title={`${priceText(price)} at ${price.name}`}
                  subtitle={[seenText(price.date), price.notes].filter(Boolean).join(' · ')}
                  onPress={() => router.push(`/life/money/prices/price?product=${product.id}&id=${price.id}` as Href)}
                />
              ))}
            </ListGroup>
          </View>
        ))
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>No prices yet</Text>
          <Small>Add a price you saw at a shop, with the date. Nothing is filled in for you.</Small>
        </View>
      )}
    </Screen>
  )
}
