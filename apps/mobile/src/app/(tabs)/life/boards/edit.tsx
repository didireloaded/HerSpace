import { randomUUID } from 'expo-crypto'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { goBack, stripMeta } from '@/hooks'
import { discardPhoto, keepFile } from '@/media'
import { blankItem, isHttpsUrl, itemsIn } from '@/model'
import { PhotoField } from '@/photo-field'
import { useStore } from '@/store'
import { ErrorState, Field, FormSheet, Input, LoadingState, Screen, Small } from '@/ui'
import { boardAreas, isBoardArea } from './index'

function parseTags(text: string) {
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of text.split(',')) {
    const t = raw.trim().slice(0, 30)
    if (t && !seen.has(t.toLowerCase())) {
      seen.add(t.toLowerCase())
      out.push(t)
    }
  }
  return out
}

// Add or edit one image on a board (?area=, ?id=). Your own photo or screenshot only. Deleting discards the stored copy.
export default function BoardImage() {
  const { area, id } = useLocalSearchParams<{ area?: string; id?: string }>()
  const { status, reload, items, save, remove, notify } = useStore()
  const existing = itemsIn(items, 'inspiration').find((i) => i.id === id)
  const [name, setName] = useState(existing?.name ?? '')
  const [photo, setPhoto] = useState(existing?.photo ?? '')
  const [tagText, setTagText] = useState(existing?.tags.join(', ') ?? '')
  const [credit, setCredit] = useState(existing?.fields.credit ?? '')
  const [link, setLink] = useState(existing?.link ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const boardKey = existing?.status ?? area
  const title = existing ? 'Edit image' : 'Add an image'
  const header = <Stack.Screen options={{ title }} />

  if (status.state === 'error')
    return (
      <Screen>
        {header}
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        {header}
        <LoadingState rows={3} />
      </Screen>
    )
  if (!isBoardArea(boardKey))
    return (
      <Screen>
        {header}
        <ErrorState message="This board could not be found. Go back and choose one." onRetry={reload} />
      </Screen>
    )
  const board = boardAreas.find((a) => a.key === boardKey)

  return (
    <>
      {header}
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!photo) return 'Add a photo or screenshot.'
          if (!name.trim()) return 'Write a short caption.'
          if (link.trim() && !isHttpsUrl(link.trim())) return 'Links need to start with https://.'
          const recordId = existing?.id ?? randomUUID()
          const stored = photo === existing?.photo ? photo : keepFile(photo, recordId, 'items')
          const fields = { ...(existing?.fields ?? {}) }
          if (credit.trim()) fields.credit = credit.trim()
          else delete fields.credit
          await save(
            'item',
            {
              ...(existing ? stripMeta(existing) : blankItem('inspiration')),
              status: boardKey,
              name: name.trim(),
              photo: stored,
              tags: parseTags(tagText),
              link: link.trim(),
              notes: notes.trim(),
              fields,
            },
            recordId,
          )
          if (existing?.photo && existing.photo !== stored) discardPhoto(existing.photo)
          goBack()
          notify('Image saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('item', existing.id)
            discardPhoto(existing.photo)
            goBack()
            notify('Image deleted')
          })
        }
        deleteLabel="Delete this image? Its stored copy is removed from this phone."
      >
        <Small>{`${board?.title} board. Use your own photos and screenshots. Boards are private and not shared.`}</Small>
        <PhotoField label="Photo" value={photo} onChange={setPhoto} ratio={0.85} hint="Your photo or screenshot stays on this phone." />
        <Field label="Caption">
          <Input value={name} onChangeText={setName} maxLength={80} placeholder="Linen shirt, rolled sleeves" />
        </Field>
        <Field label="Tags" optional>
          <Input value={tagText} onChangeText={setTagText} maxLength={200} autoCapitalize="none" placeholder="summer, neutral, gold" />
        </Field>
        <Small>Separate tags with commas. The filter on the board uses the tags you have typed.</Small>
        <Field label="Source credit" optional>
          <Input value={credit} onChangeText={setCredit} maxLength={120} placeholder="Photo by a friend, or the shop or person it came from" />
        </Field>
        <Field label="Link" optional>
          <Input value={link} onChangeText={setLink} maxLength={500} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="https://" />
        </Field>
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
      </FormSheet>
    </>
  )
}
