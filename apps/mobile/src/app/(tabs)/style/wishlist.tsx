import { formatMoney } from '@her-space/domain'
import { router } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { SpaceOff } from '@/space-off'
import { useStore } from '@/store'
import { space } from '@/theme'
import { Action, Chip, Empty, ListGroup, Row, Screen, Small } from '@/ui'

const rank = { high: 0, medium: 1, low: 2 } as const

// W13 Wishlist. Links open in your browser; nothing is bought or tracked.
export default function Wishlist() {
  const { wishes, garments, profile } = useStore()
  const [bought, setBought] = useState(false)
  if (!profile.spaces.wardrobe) return <SpaceOff title="Wishlist" space="Wardrobe" />
  const list = wishes.filter((w) => w.bought === bought).sort((a, b) => rank[a.priority] - rank[b.priority] || a.name.localeCompare(b.name))
  const totals = new Map<string, number>()
  for (const w of wishes) if (!w.bought && w.price != null) totals.set(w.currency, (totals.get(w.currency) ?? 0) + w.price)
  return (
    <Screen>
      <View style={{ flexDirection: 'row', gap: space.s }}>
        <Chip label="Wanted" selected={!bought} onPress={() => setBought(false)} />
        <Chip label="Bought" selected={bought} onPress={() => setBought(true)} />
      </View>
      <Action icon="plus" onPress={() => router.push('/wish')}>
        Add item
      </Action>
      {!bought && totals.size > 0 && (
        <Small>
          {`Wanted items with a price add up to ${[...totals].map(([c, n]) => formatMoney({ amountMinor: n, currency: c as 'NAD' })).join(' and ')}.`}
        </Small>
      )}
      {list.length ? (
        <ListGroup>
          {list.map((w) => {
            const similar = w.category ? garments.filter((g) => g.category === w.category && g.status !== 'archived').length : 0
            return (
              <Row
                key={w.id}
                icon="bag"
                tone={w.priority === 'high' ? 'sage' : 'stone'}
                title={w.name}
                subtitle={[
                  w.price != null ? formatMoney({ amountMinor: w.price, currency: w.currency }) : '',
                  `${w.priority[0]!.toUpperCase()}${w.priority.slice(1)} priority`,
                  similar ? `You own ${similar} in ${w.category}` : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
                onPress={() => router.push({ pathname: '/wish', params: { id: w.id } })}
              />
            )
          })}
        </ListGroup>
      ) : (
        <Empty
          icon="bag"
          title={bought ? 'Nothing marked bought' : 'Your wishlist is empty'}
          text={bought ? 'Items you mark as bought move here.' : 'Save things you’re thinking about, with a link and price if you like.'}
        />
      )}
    </Screen>
  )
}
