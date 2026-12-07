import { formatMoney } from '@her-space/domain'
import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { StatusChip, Tag } from '@/kit'
import { itemsIn, type Item } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, Row, Screen, SearchField, Small } from '@/ui'

// BIZ-03 Product catalogue with BIZ-08 on-hand counts. Lists only what she typed. Stock never changes unless she edits it, and nothing is published.
type Filter = 'all' | 'product' | 'service' | 'hidden'

export default function Catalogue() {
  const p = usePalette()
  const { status, reload, items } = useStore()
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Catalogue' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Catalogue' }} />
        <LoadingState rows={4} />
      </Screen>
    )

  const all = itemsIn(items, 'biz-product')
  const shown = all.filter((i) => !i.done)
  const counts = {
    all: shown.length,
    product: shown.filter((i) => i.status !== 'service').length,
    service: shown.filter((i) => i.status === 'service').length,
    hidden: all.length - shown.length,
  }
  const needle = query.trim().toLowerCase()
  const list = all
    .filter((i) =>
      filter === 'hidden' ? i.done : !i.done && (filter === 'all' || (filter === 'service') === (i.status === 'service')),
    )
    .filter((i) => !needle || i.name.toLowerCase().includes(needle) || (i.fields.sku ?? '').toLowerCase().includes(needle))
    .sort((a, b) => a.name.localeCompare(b.name))

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Catalogue' }} />
      <SearchField value={query} onChangeText={setQuery} placeholder="Search name or code" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
        <StatusChip label="All" count={counts.all} selected={filter === 'all'} onPress={() => setFilter('all')} />
        <StatusChip label="Products" count={counts.product} selected={filter === 'product'} onPress={() => setFilter('product')} />
        <StatusChip label="Services" count={counts.service} selected={filter === 'service'} onPress={() => setFilter('service')} />
        <StatusChip label="Hidden" count={counts.hidden} selected={filter === 'hidden'} onPress={() => setFilter('hidden')} />
      </View>

      <Action icon="plus" onPress={() => router.push('/life/business/catalogue/edit' as Href)}>
        Add product or service
      </Action>

      {list.length ? (
        <ListGroup>
          {list.map((i, n) => (
            <Row
              key={i.id}
              first={n === 0}
              icon={i.status === 'service' ? 'tag' : 'package'}
              title={i.name || 'Untitled'}
              subtitle={subtitle(i)}
              right={i.status !== 'service' && i.quantity === 0 ? <Tag label="Out of stock" /> : undefined}
              onPress={() => router.push(`/life/business/catalogue/edit?id=${i.id}` as Href)}
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{emptyTitle(all.length, needle, filter)}</Text>
          <Small>
            {all.length
              ? 'Try another word or another filter.'
              : 'Add what you sell, with your own price and the number you have. Nothing is filled in for you and nothing is published.'}
          </Small>
        </View>
      )}
    </Screen>
  )
}

function emptyTitle(total: number, needle: string, filter: Filter) {
  if (!total) return 'No products or services yet'
  if (needle) return 'Nothing matches that search'
  if (filter === 'hidden') return 'Nothing hidden'
  return 'Nothing in this list'
}

function subtitle(i: Item) {
  const price = i.amountMinor === null ? 'No price entered' : formatMoney({ amountMinor: i.amountMinor, currency: i.currency })
  if (i.status === 'service') return `Service · ${price}`
  const stock = i.quantity === null ? 'Number in stock not entered' : `${i.quantity} in stock`
  return `${price} · ${stock}`
}
