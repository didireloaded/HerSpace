import { router } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { daysBetween, expiryText, todayKey } from '@/model'
import { SpaceOff } from '@/space-off'
import { useStore } from '@/store'
import { space } from '@/theme'
import { Action, Chip, Empty, ListGroup, Row, Screen, Small } from '@/ui'

type Filter = 'active' | 'soon' | 'finished' | 'archived'

// Fragrances are the products whose type says so. Type is free text, so match a few common words.
const isFragrance = (kind: string) => /fragrance|perfume|parfum|scent|eau de/i.test(kind)

// B04 Product shelf. Dates are the ones you entered; Her Space can’t check them.
export default function Products() {
  const { products, profile } = useStore()
  const [filter, setFilter] = useState<Filter>('active')
  const [fragrancesOnly, setFragrancesOnly] = useState(false)
  if (!profile.spaces.routines) return <SpaceOff title="Product shelf" space="Beauty" />
  const today = todayKey()
  const list = products
    .filter((p) =>
      filter === 'soon'
        ? p.status === 'active' && !!p.expires && daysBetween(today, p.expires) <= 30
        : p.status === filter,
    )
    .filter((p) => !fragrancesOnly || isFragrance(p.kind))
    .sort((a, b) => (a.expires || '9999').localeCompare(b.expires || '9999'))
  return (
    <Screen>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
        {(['active', 'soon', 'finished', 'archived'] as const).map((f) => (
          <Chip key={f} label={{ active: 'In use', soon: 'Use soon', finished: 'Finished', archived: 'Archived' }[f]} selected={filter === f} onPress={() => setFilter(f)} />
        ))}
        <Chip label="Fragrances" selected={fragrancesOnly} onPress={() => setFragrancesOnly((on) => !on)} />
      </View>
      <Action icon="plus" onPress={() => router.push('/product')}>
        Add product
      </Action>
      {list.length ? (
        <ListGroup>
          {list.map((p) => (
            <Row
              key={p.id}
              icon="package"
              tone="lilac"
              title={p.name}
              subtitle={[p.brand, p.kind, p.status === 'active' ? expiryText(p, today) : ''].filter(Boolean).join(' · ')}
              onPress={() => router.push({ pathname: '/style/beauty/products/[id]', params: { id: p.id } })}
            />
          ))}
        </ListGroup>
      ) : (
        <Empty
          icon="package"
          title={filter === 'active' ? 'Your shelf is empty' : 'Nothing here'}
          text={filter === 'active' ? 'Add the products you use, with the date you opened them and a use-by date if you know it.' : 'Products move here when they match this filter.'}
        />
      )}
      <Small>Use-by dates are what you entered. They aren’t a safety guarantee.</Small>
    </Screen>
  )
}
