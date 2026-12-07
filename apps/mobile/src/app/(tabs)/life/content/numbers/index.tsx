import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { collection as contentCollection } from '@/features/content'
import { changeSince, collection, formatCount, metrics, newestFirst, numberOf, previousEntry } from '@/features/numbers'
import { isDateKey, itemsIn, longDate, type Item } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, Chip, ErrorState, ListGroup, LoadingState, Row, Screen, Small } from '@/ui'

// CONTENT-12 Content performance journal. Lists numbers she copied in by hand and the exact change since her previous entry for the same post. Nothing is imported, and there are no rates, scores, benchmarks or rankings.
export default function Numbers() {
  const p = usePalette()
  const { status, reload, items } = useStore()
  const [platform, setPlatform] = useState('')

  const title = <Stack.Screen options={{ title: 'Content numbers' }} />
  if (status.state === 'error')
    return (
      <Screen>
        {title}
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        {title}
        <LoadingState rows={3} />
      </Screen>
    )

  const all = itemsIn(items, collection)
  const posts = itemsIn(items, contentCollection)
  const used = [...new Set(all.map((e) => e.fields.platform ?? '').filter(Boolean))].sort((a, b) => a.localeCompare(b))
  const active = used.includes(platform) ? platform : ''
  const list = all.filter((e) => !active || e.fields.platform === active).sort(newestFirst)

  return (
    <Screen>
      {title}
      <Small>You copy these numbers in yourself. Nothing is imported from any platform.</Small>

      {used.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel="Filter by platform" contentContainerStyle={{ gap: space.s }}>
          <Chip label="All" selected={!active} onPress={() => setPlatform('')} />
          {used.map((u) => (
            <Chip key={u} label={u} selected={active === u} onPress={() => setPlatform(active === u ? '' : u)} />
          ))}
        </ScrollView>
      ) : null}

      <Action icon="plus" onPress={() => router.push('/life/content/numbers/edit' as Href)}>
        Add numbers
      </Action>

      {list.length ? (
        <ListGroup>
          {list.map((e, i) => (
            <Row
              key={e.id}
              first={i === 0}
              icon="chart"
              title={heading(e, posts)}
              subtitle={subtitle(e, all)}
              onPress={() => router.push(`/life/content/numbers/edit?id=${e.id}` as Href)}
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{all.length ? 'No entries for this platform' : 'No numbers yet'}</Text>
          <Small>
            {all.length
              ? 'Choose All to see every entry.'
              : 'After you look at a post’s numbers on its platform, add them here with the date you noted them. Nothing is filled in for you.'}
          </Small>
        </View>
      )}
    </Screen>
  )
}

function heading(e: Item, posts: Item[]) {
  const post = e.refId ? posts.find((c) => c.id === e.refId) : undefined
  return post?.name || e.name || (e.refId ? 'Post no longer in your content' : 'Untitled entry')
}

function numbersText(e: Item) {
  const parts = metrics.flatMap((m) => {
    const n = numberOf(e, m.key)
    return n === null ? [] : [`${m.label} ${formatCount(n)}`]
  })
  return parts.length ? parts.join(' · ') : 'No numbers entered'
}

function changeLine(e: Item, all: Item[]) {
  const prev = previousEntry(e, all)
  if (!prev) return ''
  const changes = changeSince(e, prev)
  if (!changes.length) return `Since ${longDate(prev.date)}: no matching numbers to compare`
  return `Since ${longDate(prev.date)}: ${changes.map((c) => `${c.label} ${c.text}`).join(' · ')}`
}

function subtitle(e: Item, all: Item[]) {
  const head = [e.fields.platform, isDateKey(e.date) ? `Noted ${longDate(e.date)}` : ''].filter(Boolean).join(' · ')
  return [head, numbersText(e), changeLine(e, all)].filter(Boolean).join('\n')
}
