import { formatMoney } from '@her-space/domain'
import { router } from 'expo-router'
import { Text, View } from 'react-native'
import { addDays, longDate, todayKey } from '@/model'
import { SpaceOff } from '@/space-off'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, Empty, ListGroup, Row, Screen, SectionHead, Small } from '@/ui'
import { wearStats } from '@/wardrobe'

// W12 Wear history. Every number comes from wears you logged.
export default function Insights() {
  const p = usePalette()
  const { garments, wears, profile } = useStore()
  if (!profile.spaces.wardrobe) return <SpaceOff title="Wear history" space="Wardrobe" />
  const items = garments.filter((g) => g.status !== 'archived').map((g) => ({ g, ...wearStats(g, wears) }))
  const since = addDays(todayKey(), -30)
  const recent = wears.filter((w) => w.date >= since).length
  const most = [...items].filter((i) => i.count).sort((a, b) => b.count - a.count).slice(0, 5)
  const never = items.filter((i) => !i.count)
  if (!wears.length)
    return (
      <Screen>
        <Empty icon="chart" title="No wears logged yet" text="Log what you wear from an item or outfit and your history builds up here. Nothing is estimated.">
          <Action secondary onPress={() => router.push('/style/wardrobe')}>
            Browse items
          </Action>
        </Empty>
      </Screen>
    )
  return (
    <Screen>
      <View style={{ flexDirection: 'row', gap: space.xxl }}>
        {[
          { n: wears.length, l: 'wears logged' },
          { n: recent, l: 'in the last 30 days' },
          { n: never.length, l: 'items not worn yet' },
        ].map((s) => (
          <View key={s.l} style={{ flex: 1 }}>
            <Text style={[type.greeting, { color: p.ink, fontVariant: ['tabular-nums'] }]}>{s.n}</Text>
            <Small>{s.l}</Small>
          </View>
        ))}
      </View>
      <View>
        <SectionHead title="Most worn" />
        <ListGroup>
          {most.map(({ g, count, last }) => (
            <Row
              key={g.id}
              icon="shirt"
              title={g.name}
              subtitle={`${count} ${count === 1 ? 'wear' : 'wears'} · last ${longDate(last)}${g.price != null ? ` · ${formatMoney({ amountMinor: Math.round(g.price / count), currency: g.currency })} per wear` : ''}`}
              onPress={() => router.push({ pathname: '/style/wardrobe/[id]', params: { id: g.id } })}
            />
          ))}
        </ListGroup>
      </View>
      {never.length > 0 && (
        <View>
          <SectionHead title="Not worn yet" />
          <ListGroup>
            {never.map(({ g }) => (
              <Row key={g.id} icon="shirt" tone="stone" title={g.name} subtitle={g.category} onPress={() => router.push({ pathname: '/style/wardrobe/[id]', params: { id: g.id } })} />
            ))}
          </ListGroup>
        </View>
      )}
      <Small>Cost per wear appears only for items with a price you entered.</Small>
    </Screen>
  )
}
