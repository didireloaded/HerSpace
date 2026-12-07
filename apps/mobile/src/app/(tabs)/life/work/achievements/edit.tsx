import { randomUUID } from 'expo-crypto'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { achievementCollection, allTags, isHttpsLink, parseTags } from '@/features/achievements'
import { goBack, stripMeta } from '@/hooks'
import { discardPhoto, keepFile } from '@/media'
import { blankItem, isDateKey, itemsIn } from '@/model'
import { PhotoField } from '@/photo-field'
import { useStore } from '@/store'
import { space } from '@/theme'
import { Chip, DateField, ErrorState, Field, FormSheet, Input, LoadingState, Screen, Small } from '@/ui'

// CAREER-01 achievement editor. Stores your own words, date, place, link and photo. Nothing is rewritten, scored or shared.
export default function AchievementEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, status, reload, save, remove, notify } = useStore()
  const existing = itemsIn(items, achievementCollection).find((i) => i.id === id)
  const [name, setName] = useState(existing?.name ?? '')
  const [date, setDate] = useState(existing?.date ?? '')
  const [where, setWhere] = useState(existing?.fields.where ?? '')
  const [result, setResult] = useState(existing?.fields.result ?? '')
  const [link, setLink] = useState(existing?.link ?? '')
  const [photo, setPhoto] = useState(existing?.photo ?? '')
  const [tagText, setTagText] = useState(existing?.tags.join(', ') ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const title = existing ? 'Edit achievement' : 'New achievement'

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Achievement' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  const current = parseTags(tagText)
  const suggestions = allTags(itemsIn(items, achievementCollection)).filter((t) => !current.some((c) => c.toLowerCase() === t.toLowerCase()))

  return (
    <>
      <Stack.Screen options={{ title }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Write what you did.'
          if (!date) return 'Pick the date.'
          if (!isDateKey(date)) return 'Pick a valid date.'
          if (link.trim() && !isHttpsLink(link.trim())) return 'The evidence link must start with https://.'
          const recordId = existing?.id ?? randomUUID()
          let stored = existing?.photo ?? ''
          if (photo !== stored) stored = photo ? keepFile(photo, recordId, 'items') : ''
          await save(
            'item',
            {
              ...(existing ? stripMeta(existing) : blankItem(achievementCollection)),
              name: name.trim(),
              date,
              link: link.trim(),
              photo: stored,
              tags: current,
              notes: notes.trim(),
              fields: { ...(existing?.fields ?? {}), where: where.trim(), result: result.trim() },
            },
            recordId,
          )
          if (existing?.photo && existing.photo !== stored) discardPhoto(existing.photo)
          goBack()
          notify('Achievement saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('item', existing.id)
            discardPhoto(existing.photo)
            goBack()
            notify('Achievement deleted')
          })
        }
        deleteLabel="Delete this achievement?"
      >
        <Field label="What you did">
          <Input value={name} onChangeText={setName} maxLength={160} multiline autoFocus={!existing} />
        </Field>
        <DateField label="Date" value={date} onChange={setDate} />
        <Field label="Where, such as employer or project" optional>
          <Input value={where} onChangeText={setWhere} maxLength={100} />
        </Field>
        <Field label="The result, in your words" optional>
          <Input value={result} onChangeText={setResult} maxLength={600} multiline />
        </Field>
        <Field label="Evidence link (https only)" optional>
          <Input value={link} onChangeText={setLink} maxLength={300} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="https://" />
        </Field>
        <PhotoField label="Photo" value={photo} onChange={setPhoto} hint="Photos stay on this phone." />
        <Field label="Tags, separated by commas" optional>
          <Input value={tagText} onChangeText={setTagText} maxLength={200} autoCapitalize="none" />
        </Field>
        {suggestions.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
            {suggestions.map((t) => (
              <Chip key={t} label={`Add ${t}`} selected={false} onPress={() => setTagText([...current, t].join(', '))} />
            ))}
          </View>
        ) : null}
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={1000} multiline />
        </Field>
        <Small>Don’t store passwords or confidential company documents here. The link and photo stay as you saved them.</Small>
      </FormSheet>
    </>
  )
}
