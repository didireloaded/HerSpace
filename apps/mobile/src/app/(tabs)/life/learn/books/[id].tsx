import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { useState } from 'react'
import { Alert, View } from 'react-native'
import { goBack, stripMeta } from '@/hooks'
import { Card, Tag } from '@/kit'
import { longDate, isDateKey } from '@/model'
import { useStore } from '@/store'
import { space } from '@/theme'
import { Action, Body, ErrorState, Field, Input, LoadingState, NotFoundState, Photo, ProgressBar, Screen, Small, FormError } from '@/ui'
import { BOOK, bookStatusLabels, pageText, parseWhole, progressOf, statusOf, totalPages } from '@/features/books'

// LEARN-01 to LEARN-03 book view with a quick page update. Reaching the last page offers to mark the book finished, and only does so when she says yes.
export default function BookDetail() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { items, status, reload, save, notify } = useStore()
  const book = items.find((i) => i.id === id && i.collection === BOOK)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Book' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Book' }} />
        <LoadingState rows={3} />
      </Screen>
    )
  if (!book)
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Book' }} />
        <NotFoundState what="book" onBack={goBack} />
      </Screen>
    )

  const state = statusOf(book)
  const total = totalPages(book)
  const progress = progressOf(book)
  const author = book.fields.author
  const rating = book.fields.rating

  async function updatePage() {
    if (!book) return
    const next = parseWhole(draft)
    if (next === null) return setError('Enter the page as a whole number.')
    if (total !== null && next > total) return setError(`The book has ${total} pages. Enter a page up to ${total}.`)
    setError('')
    await save('item', { ...stripMeta(book), quantity: next, unit: 'page' }, book.id)
    setDraft('')
    notify('Page saved')
    if (total !== null && next === total && state !== 'finished') {
      Alert.alert('You’re on the last page', 'Mark this book as finished?', [
        { text: 'Not yet', style: 'cancel' },
        {
          text: 'Mark finished',
          onPress: () => void save('item', { ...stripMeta(book), quantity: next, unit: 'page', status: 'finished' }, book.id),
        },
      ])
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: book.name || 'Book' }} />
      <Card style={{ gap: space.m }}>
        {book.photo ? <Photo uri={book.photo} label={`Cover of ${book.name}`} /> : null}
        <Body>{book.name}</Body>
        {author ? <Small>{author}</Small> : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
          <Tag label={bookStatusLabels[state]} />
          {book.fields.format ? <Tag label={book.fields.format} /> : null}
          {state === 'finished' && rating ? <Tag icon="star" label={`${rating} of 5`} /> : null}
          {book.tags.map((t) => (
            <Tag key={t} label={t} />
          ))}
        </View>
        {pageText(book) ? <Small>{pageText(book)}</Small> : null}
        {progress !== null ? <ProgressBar value={progress} label={pageText(book)} /> : null}
        {isDateKey(book.date) ? <Small>Started {longDate(book.date)}</Small> : null}
        {isDateKey(book.until) ? <Small>Finished {longDate(book.until)}</Small> : null}
      </Card>

      {state !== 'finished' ? (
        <View style={{ gap: space.s }}>
          <Field label="Update page">
            <Input
              value={draft}
              onChangeText={setDraft}
              keyboardType="number-pad"
              maxLength={6}
              placeholder={book.quantity !== null ? `Now on page ${book.quantity}` : 'Page number'}
              accessibilityLabel="New page number"
            />
          </Field>
          <FormError message={error} />
          <Action onPress={() => void updatePage()} disabled={!draft.trim()}>
            Save page
          </Action>
        </View>
      ) : null}

      {book.notes ? (
        <View style={{ gap: space.xs }}>
          <Small>Notes</Small>
          <Body>{book.notes}</Body>
        </View>
      ) : null}

      <Action secondary icon="edit" onPress={() => router.push(`/life/learn/books/edit?id=${book.id}` as Href)}>
        Edit
      </Action>
    </Screen>
  )
}
