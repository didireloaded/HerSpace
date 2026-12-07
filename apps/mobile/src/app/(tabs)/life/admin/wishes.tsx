import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { plural, type LifeWish, type WishPriority } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, Chip, ErrorState, ListGroup, LoadingState, Row, Screen, Segmented, Small } from '@/ui'

const priorityText: Record<WishPriority, string> = { low: 'Low', medium: 'Medium', high: 'High' }
// Items saved without a list name sit in this one.
const listNameOf = (w: Pick<LifeWish, 'list'>) => w.list.trim() || 'My list'

// LIFE-03 Personal wish lists. Named lists for things you want that are not clothing. Clothing stays in Style.
export default function Wishes() {
  const p = usePalette()
  const { status, reload, lifeWishes } = useStore()
  const [view, setView] = useState<'wanted' | 'got'>('wanted')
  const [list, setList] = useState<string>('All')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Wish lists' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Wish lists' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const lists = [...new Set(lifeWishes.map(listNameOf))].sort((a, b) => a.localeCompare(b))
  const wantedCount = lifeWishes.filter((w) => !w.got).length
  const gotCount = lifeWishes.length - wantedCount
  const shown = lifeWishes
    .filter((w) => (view === 'got' ? w.got : !w.got))
    .filter((w) => list === 'All' || listNameOf(w) === list)
    .sort(byPriority)
  const activeList = list !== 'All' && !lists.includes(list) ? 'All' : list

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Wish lists' }} />
      <Segmented
        label="Wanted or got"
        value={view}
        onChange={setView}
        options={[
          { value: 'wanted', label: `Wanted ${wantedCount}` },
          { value: 'got', label: `Got ${gotCount}` },
        ]}
      />

      {lists.length > 1 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
          {['All', ...lists].map((name) => (
            <Chip key={name} label={name} selected={activeList === name} onPress={() => setList(name)} />
          ))}
        </View>
      ) : null}

      <Action icon="plus" onPress={() => router.push('/life/admin/wish' as Href)}>
        Add to a list
      </Action>

      {shown.length ? (
        <ListGroup>
          {shown.map((w) => (
            <Row
              key={w.id}
              icon="star"
              tone={w.priority === 'high' ? 'sage' : 'stone'}
              title={w.name || 'Untitled wish'}
              subtitle={[listNameOf(w), `${priorityText[w.priority]} priority`].join(' · ')}
              onPress={() => router.push(`/life/admin/wish?id=${w.id}` as Href)}
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{view === 'got' ? 'Nothing marked got' : 'Nothing on your lists yet'}</Text>
          <Small>
            {view === 'got'
              ? 'Items you mark as got move here.'
              : 'Keep a list for home, gifts, trips or anything else you are hoping for.'}
          </Small>
        </View>
      )}
      {lifeWishes.length ? <Small>{plural(lifeWishes.length, 'item')} across {plural(lists.length, 'list')}</Small> : null}
    </Screen>
  )
}

const rank = { high: 0, medium: 1, low: 2 } as const
function byPriority(a: LifeWish, b: LifeWish) {
  return rank[a.priority] - rank[b.priority] || a.name.localeCompare(b.name)
}
