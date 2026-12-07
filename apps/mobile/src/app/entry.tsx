import { randomUUID } from 'expo-crypto'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { AudioClip } from '@/audio'
import { goBack } from '@/hooks'
import { LinkRow } from '@/kit'
import { deniedText, discardPhoto, keepFile, pickImage } from '@/media'
import { isDateKey, moodLabels, moods, todayKey, type Mood } from '@/model'
import { useStore } from '@/store'
import { radius, space, type, usePalette } from '@/theme'
import { Action, Choices, DateField, Field, FieldLabel, FormError, FormSheet, IconButton, Input, Photo, PrivacyNote, Small } from '@/ui'

// J02 Write entry, also used for T11 Daily note when opened with a prompt.
export default function EntrySheet() {
  const params = useLocalSearchParams<{ id?: string; prompt?: string; audio?: string; body?: string }>()
  const p = usePalette()
  const { entries, save, remove, notify } = useStore()
  const entry = entries.find((item) => item.id === params.id)
  const prompt = entry?.prompt ?? params.prompt ?? ''
  const [title, setTitle] = useState(entry?.title ?? '')
  const [date, setDate] = useState(entry?.date ?? todayKey())
  const [body, setBody] = useState(entry?.body ?? params.body ?? '')
  const [mood, setMood] = useState<Mood | ''>(entry?.mood ?? '')
  const [tags, setTags] = useState((entry?.tags ?? []).join(', '))
  const [photos, setPhotos] = useState<string[]>(entry?.photos ?? [])
  const [audio, setAudio] = useState(entry?.audio ?? params.audio ?? '')
  const [photoError, setPhotoError] = useState('')

  async function addPhoto(source: 'camera' | 'library') {
    setPhotoError('')
    try {
      const result = await pickImage(source)
      if (result.state === 'denied') setPhotoError(deniedText(source))
      if (result.state === 'picked') setPhotos((list) => [...list, result.uri])
    } catch {
      setPhotoError('Couldn’t open that photo. Try another one.')
    }
  }

  return (
    <>
      <Stack.Screen options={{ title: entry ? 'Edit entry' : prompt ? 'Daily note' : 'Write entry' }} />
      <FormSheet
        submit="Save entry"
        deleteLabel="Delete this entry, its photos and voice note?"
        onSubmit={async () => {
          const text = body.trim()
          if (!text && !audio) return 'Write something or record a voice note before saving.'
          if (!isDateKey(date)) return 'Choose a date.'
          const id = entry?.id ?? randomUUID()
          const kept = photos.map((uri) => (entry?.photos.includes(uri) ? uri : keepFile(uri, id, 'journal')))
          await save(
            'entry',
            {
              title: title.trim() || (prompt ? prompt : 'Untitled entry'),
              body: text,
              date,
              mood,
              tags: [...new Set(tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean))].slice(0, 12),
              photos: kept,
              audio,
              prompt,
              // Keep wellbeing fields so editing a letter or record from the journal never drops its type or delivery date.
              ...(entry?.type ? { type: entry.type } : {}),
              ...(entry?.deliverOn ? { deliverOn: entry.deliverOn } : {}),
              ...(entry?.openedAt ? { openedAt: entry.openedAt } : {}),
            },
            id,
          )
          entry?.photos.filter((uri) => !kept.includes(uri)).forEach(discardPhoto)
          if (entry?.audio && entry.audio !== audio) discardPhoto(entry.audio)
          goBack()
          notify('Entry saved')
        }}
        onDelete={
          entry &&
          (async () => {
            await remove('entry', entry.id)
            entry.photos.forEach(discardPhoto)
            discardPhoto(entry.audio)
            goBack()
            notify('Entry deleted')
          })
        }
      >
        <PrivacyNote>Only you can read this. It’s stored on this phone.</PrivacyNote>
        {prompt ? (
          <View style={{ padding: space.m, borderRadius: radius.control, backgroundColor: p.fill }}>
            <Small>Prompt</Small>
            <Text style={[type.body, { color: p.ink }]}>{prompt}</Text>
          </View>
        ) : null}
        <Field label="Title" optional>
          <Input value={title} onChangeText={setTitle} placeholder={prompt || 'Untitled entry'} maxLength={100} />
        </Field>
        <DateField label="Date" value={date} onChange={setDate} />
        <Choices label="Mood" optional options={moods} labels={moodLabels} value={mood} onChange={(m) => setMood(m === mood ? '' : m)} />
        <Field label="Your thoughts">
          <Input value={body} onChangeText={setBody} placeholder="What’s on your mind?" maxLength={10000} multiline autoFocus={!entry && !audio} />
        </Field>
        {audio ? (
          <View style={{ gap: space.s }}>
            <FieldLabel label="Voice note" />
            <AudioClip uri={audio} />
            <View style={{ alignItems: 'flex-start' }}>
              <Action secondary danger onPress={() => setAudio('')}>
                Remove voice note
              </Action>
            </View>
          </View>
        ) : null}
        <View style={{ gap: space.s }}>
          <FieldLabel label="Photos" optional />
          {photos.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
              {photos.map((uri, i) => (
                <View key={uri} style={{ width: 88, height: 88, borderRadius: radius.field, overflow: 'hidden' }}>
                  <Photo uri={uri} label={`Photo ${i + 1}`} />
                  <View style={{ position: 'absolute', top: 0, right: 0, backgroundColor: p.surface, borderBottomLeftRadius: radius.field }}>
                    <IconButton icon="x" label={`Remove photo ${i + 1}`} tint={p.danger} onPress={() => setPhotos((l) => l.filter((x) => x !== uri))} />
                  </View>
                </View>
              ))}
            </View>
          )}
          <View style={{ flexDirection: 'row', gap: space.s }}>
            <Action secondary icon="image" style={{ flex: 1 }} onPress={() => void addPhoto('library')}>
              Add photo
            </Action>
            <Action secondary icon="camera" style={{ flex: 1 }} onPress={() => void addPhoto('camera')}>
              Take photo
            </Action>
          </View>
          <FormError message={photoError} />
        </View>
        <Field label="Tags" optional>
          <Input value={tags} onChangeText={setTags} placeholder="work, family" maxLength={200} autoCapitalize="none" />
        </Field>
        {!entry && !audio ? (
          <LinkRow icon="mic" title="Record a voice note instead" onPress={() => router.replace('/record')} />
        ) : null}
      </FormSheet>
    </>
  )
}
