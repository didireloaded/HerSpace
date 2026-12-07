import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { StatusChip } from '@/kit'
import { itemsIn, shortDate, isDateKey, type Item } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, Row, Screen, SearchField, Small } from '@/ui'
import { collection, statusLabels, statusOf, type ContentStatus } from '@/features/content'

// CONTENT-01, CONTENT-02, CONTENT-08, BIZ-10 Content idea vault and approval tracker. Her own notes only: nothing is posted, scheduled or connected to a platform.
const filters: ContentStatus[] = ['planned', 'drafted', 'review', 'approved', 'published']

export default function ContentIdeas() {
  const p = usePalette()
  const { status, reload, items } = useStore()
  const [filter, setFilter] = useState<ContentStatus>('planned')
  const [query, setQuery] = useState('')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Content ideas' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Content ideas' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const all = itemsIn(items, collection)
  const count = (s: ContentStatus) => all.filter((i) => statusOf(i) === s).length
  const needle = query.trim().toLowerCase()
  const list = all
    .filter((i) => statusOf(i) === filter)
    .filter((i) => !needle || i.name.toLowerCase().includes(needle) || i.tags.some((t) => t.toLowerCase().includes(needle)))
    .sort(byDate)

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Content ideas' }} />
      <SearchField value={query} onChangeText={setQuery} placeholder="Search titles and tags" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
        {filters.map((s) => (
          <StatusChip key={s} label={statusLabels[s]} count={count(s)} selected={filter === s} onPress={() => setFilter(s)} />
        ))}
      </View>
      <View style={{ alignItems: 'flex-start' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Archived, ${count('archived')}`}
          accessibilityState={{ selected: filter === 'archived' }}
          onPress={() => setFilter('archived')}
          style={{ minHeight: 44, justifyContent: 'center' }}
        >
          <Text style={[type.small, { color: filter === 'archived' ? p.ink : p.muted, fontWeight: filter === 'archived' ? '600' : '400' }]}>
            {`Archived (${count('archived')})`}
          </Text>
        </Pressable>
      </View>

      <Action icon="plus" onPress={() => router.push('/life/content/ideas/edit' as Href)}>
        Add idea
      </Action>
      <Action secondary icon="calendar" onPress={() => router.push('/life/content/ideas/calendar' as Href)}>
        Calendar
      </Action>

      {list.length ? (
        <ListGroup>
          {list.map((i, n) => (
            <Row
              key={i.id}
              first={n === 0}
              title={i.name || 'Untitled idea'}
              subtitle={subtitle(i)}
              onPress={() => router.push(`/life/content/ideas/edit?id=${i.id}` as Href)}
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{needle ? 'No matches' : all.length ? `Nothing in ${statusLabels[filter].toLowerCase()}` : 'No ideas yet'}</Text>
          <Small>
            {needle
              ? 'Try a different title or tag.'
              : all.length
                ? 'Change an idea’s status when it moves on.'
                : 'Add an idea, a caption draft or a planned date. Nothing is filled in for you, and nothing is posted from here.'}
          </Small>
        </View>
      )}
    </Screen>
  )
}

function byDate(a: Item, b: Item) {
  const da = isDateKey(a.date) ? a.date : '9999-12-31'
  const db = isDateKey(b.date) ? b.date : '9999-12-31'
  return da.localeCompare(db) || a.name.localeCompare(b.name)
}

function subtitle(i: Item) {
  return [i.fields.platform || 'No platform', isDateKey(i.date) ? `planned ${shortDate(i.date)}` : 'no planned date'].join(' · ')
}
