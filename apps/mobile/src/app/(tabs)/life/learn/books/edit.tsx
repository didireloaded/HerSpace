import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { useState } from 'react'
import { goBack, stripMeta } from '@/hooks'
import { keepFile, discardPhoto } from '@/media'
import { blankItem, isDateKey } from '@/model'
import { PhotoField } from '@/photo-field'
import { useStore } from '@/store'
import { Choices, DateField, ErrorState, Field, FormSheet, Input, LoadingState, Pair, Screen, Small } from '@/ui'
import { View } from 'react-native'
import { BOOK, bookFormats, bookStatuses, bookStatusLabels, parseWhole, statusOf, type BookFormat, type BookStatus } from '@/features/books'

// LEARN-01 to LEARN-03 book editor. Title, pages, rating and photo are typed or taken by her. Nothing is looked up online.
export default function BookForm() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, status, reload, save, remove, notify } = useStore()
  const existing = items.find((i) => i.id === id && i.collection === BOOK)
  const [name, setName] = useState(existing?.name ?? '')
  const [author, setAuthor] = useState(existing?.fields.author ?? '')
  const [format, setFormat] = useState<BookFormat | ''>((bookFormats.find((f) => f === existing?.fields.format) ?? '') as BookFormat | '')
  const [pages, setPages] = useState(existing?.fields.pages ?? '')
  const [page, setPage] = useState(existing?.quantity != null ? String(existing.quantity) : '')
  const [state, setState] = useState<BookStatus>(existing ? statusOf(existing) : 'want')
  const [started, setStarted] = useState(existing?.date ?? '')
  const [finished, setFinished] = useState(existing?.until ?? '')
  const [rating, setRating] = useState(existing?.fields.rating ?? '')
  const [photo, setPhoto] = useState(existing?.photo ?? '')
  const [tags, setTags] = useState(existing?.tags.join(', ') ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: existing ? 'Edit book' : 'New book' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Book' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit book' : 'New book' }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter the title.'
          const total = pages.trim() ? parseWhole(pages) : null
          if (pages.trim() && (total === null || total < 1)) return 'Enter total pages as a whole number, or leave it empty.'
          const current = page.trim() ? parseWhole(page) : null
          if (page.trim() && current === null) return 'Enter the current page as a whole number, or leave it empty.'
          if (current !== null && total !== null && current > total) return 'The current page can’t be higher than the total pages.'
          if (started && !isDateKey(started)) return 'Pick a valid start date or clear it.'
          if (finished && !isDateKey(finished)) return 'Pick a valid finish date or clear it.'
          if (started && finished && finished < started) return 'The finish date can’t be before the start date.'

          let kept = photo
          if (photo && photo !== existing?.photo) kept = keepFile(photo, existing?.id ?? 'book', 'items')
          if (existing?.photo && existing.photo !== kept) discardPhoto(existing.photo)

          const fields: Record<string, string> = { ...(existing?.fields ?? {}) }
          const set = (k: string, v: string) => {
            if (v) fields[k] = v
            else delete fields[k]
          }
          set('author', author.trim())
          set('format', format)
          set('pages', total === null ? '' : String(total))
          set('rating', state === 'finished' ? rating : '')

          await save(
            'item',
            {
              ...(existing ? stripMeta(existing) : blankItem(BOOK)),
              collection: BOOK,
              name: name.trim(),
              status: state,
              date: started,
              until: finished,
              quantity: current,
              unit: current === null ? '' : 'page',
              photo: kept,
              tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
              notes: notes.trim(),
              fields,
            },
            existing?.id,
          )
          goBack()
          notify('Book saved')
        }}
        onDelete={
          existing &&
          (async () => {
            discardPhoto(existing.photo)
            await remove('item', existing.id)
            router.dismissTo('/life/learn/books' as Href)
            notify('Book removed')
          })
        }
        deleteLabel="Remove this book?"
      >
        <Field label="Title">
          <Input value={name} onChangeText={setName} maxLength={120} autoFocus={!existing} />
        </Field>
        <Field label="Author" optional>
          <Input value={author} onChangeText={setAuthor} maxLength={100} />
        </Field>
        <Choices
          label="Format"
          optional
          options={bookFormats}
          value={format}
          onChange={(f) => setFormat(f === format ? '' : f)}
        />
        <Choices label="Status" options={bookStatuses} value={state} onChange={setState} labels={bookStatusLabels} />
        <Pair>
          <Field label="Total pages" optional>
            <Input value={pages} onChangeText={setPages} keyboardType="number-pad" maxLength={6} />
          </Field>
          <Field label="Current page" optional>
            <Input value={page} onChangeText={setPage} keyboardType="number-pad" maxLength={6} />
          </Field>
        </Pair>
        <Small>Progress is the page you type. It isn’t counted for you.</Small>
        <DateField label="Started" value={started} onChange={setStarted} optional />
        <DateField label="Finished" value={finished} onChange={setFinished} optional />
        {state === 'finished' ? (
          <View>
            <Choices
              label="Your rating"
              optional
              options={['1', '2', '3', '4', '5'] as const}
              value={(['1', '2', '3', '4', '5'] as const).find((r) => r === rating) ?? ''}
              onChange={(r) => setRating(r === rating ? '' : r)}
            />
          </View>
        ) : null}
        <PhotoField label="Cover photo" value={photo} onChange={setPhoto} hint="Your own photo of the cover. It stays on this phone." />
        <Field label="Tags" optional>
          <Input value={tags} onChangeText={setTags} maxLength={120} placeholder="Separate with commas" />
        </Field>
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={1000} multiline />
        </Field>
      </FormSheet>
    </>
  )
}
