import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { StatusChip } from '@/kit'
import { itemsIn, type Item } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, ProgressBar, Row, Screen, SearchField, Small } from '@/ui'
import { BOOK, bookStatuses, bookStatusLabels, pageText, progressOf, statusOf, type BookStatus } from '@/features/books'

// LEARN-01 and LEARN-02 reading list and bookshelf, LEARN-03 page progress. Typed by hand: no book files, covers or details are fetched, and nothing is recommended.
export default function Books() {
  const p = usePalette()
  const { status, reload, items } = useStore()
  const [filter, setFilter] = useState<BookStatus>('reading')
  const [query, setQuery] = useState('')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Books' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Books' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const books = itemsIn(items, BOOK)
  const q = query.trim().toLowerCase()
  const list = books
    .filter((b) => statusOf(b) === filter)
    .filter((b) => !q || b.name.toLowerCase().includes(q) || (b.fields.author ?? '').toLowerCase().includes(q))
    .sort((a, b) => a.name.localeCompare(b.name))

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Books' }} />
      <SearchField value={query} onChangeText={setQuery} placeholder="Search title or author" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.s }}>
        {bookStatuses.map((s) => (
          <StatusChip
            key={s}
            label={bookStatusLabels[s]}
            count={books.filter((b) => statusOf(b) === s).length}
            selected={filter === s}
            onPress={() => setFilter(s)}
          />
        ))}
      </ScrollView>

      <Action icon="plus" onPress={() => router.push('/life/learn/books/edit' as Href)}>
        Add book
      </Action>

      {list.length ? (
        <ListGroup>
          {list.map((b, i) => {
            const progress = statusOf(b) === 'reading' ? progressOf(b) : null
            return (
              <View key={b.id}>
                <Row
                  first={i === 0}
                  icon="journal"
                  title={b.name || 'Untitled book'}
                  subtitle={subtitle(b)}
                  onPress={() => router.push(`/life/learn/books/${b.id}` as Href)}
                />
                {progress !== null ? (
                  <View style={{ paddingHorizontal: space.l, paddingBottom: space.m }}>
                    <ProgressBar value={progress} label={`${b.name}, ${pageText(b)}`} />
                  </View>
                ) : null}
              </View>
            )
          })}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{emptyTitle(books.length, q, filter)}</Text>
          <Small>
            {books.length
              ? q
                ? 'Try a different title or author, or clear the search.'
                : 'Books you move here will show up in this list.'
              : 'Add the books you want to read or are reading. Nothing is filled in for you, and no book files or covers are downloaded.'}
          </Small>
        </View>
      )}

    </Screen>
  )
}

function emptyTitle(total: number, q: string, filter: BookStatus) {
  if (!total) return 'No books yet'
  if (q) return 'No matching books'
  return `Nothing in ${bookStatusLabels[filter].toLowerCase()}`
}

function subtitle(b: Item) {
  const parts = [b.fields.author?.trim()].filter(Boolean) as string[]
  if (statusOf(b) === 'reading') {
    const t = pageText(b)
    if (t) parts.push(t)
  }
  return parts.join(' · ') || undefined
}
