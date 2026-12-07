import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { goBack } from '@/hooks'
import { blankItem, isDateKey, itemsIn } from '@/model'
import { useStore } from '@/store'
import { space } from '@/theme'
import { Chip, Choices, DateField, ErrorState, Field, FormSheet, Input, LoadingState, Screen, Small } from '@/ui'
import { collection, formats, isHttps, parseTags, platformSuggestions, statusLabels, statuses, statusOf, type ContentStatus } from '@/features/content'

// CONTENT-01, CONTENT-02, CONTENT-08, BIZ-10 Add or edit a content idea. Records her own plan: nothing is posted or connected to a platform.
export default function ContentIdeaForm() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, status, save, remove, notify, reload } = useStore()
  const all = itemsIn(items, collection)
  const existing = id ? all.find((i) => i.id === id) : undefined
  const [name, setName] = useState(existing?.name ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [platform, setPlatform] = useState(existing?.fields.platform ?? '')
  const [format, setFormat] = useState(existing?.fields.format ?? '')
  const [date, setDate] = useState(existing?.date ?? '')
  const [state, setState] = useState<ContentStatus>(existing ? statusOf(existing) : 'planned')
  const [postedOn, setPostedOn] = useState(existing?.until ?? '')
  const [link, setLink] = useState(existing?.link ?? '')
  const [tags, setTags] = useState(existing?.tags.join(', ') ?? '')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Content idea' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Content idea' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const used = [...new Set(all.map((i) => i.fields.platform).filter(Boolean))].filter((u) => !(platformSuggestions as readonly string[]).includes(u))
  const platformChips = [...platformSuggestions, ...used]

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit idea' : 'New idea' }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Give the idea a title.'
          if (date && !isDateKey(date)) return 'Enter the planned date as a valid date.'
          if (state === 'published' && postedOn && !isDateKey(postedOn)) return 'Enter the date you posted it as a valid date.'
          const url = link.trim()
          if (url && !isHttps(url)) return 'The link must start with https://'
          const { id: _i, revision: _r, createdAt: _c, updatedAt: _u, ...kept } = existing ?? ({} as Record<string, unknown>)
          await save(
            'item',
            {
              ...blankItem(collection),
              ...kept,
              name: name.trim(),
              notes: notes.trim(),
              date,
              status: state,
              until: state === 'published' ? postedOn : '',
              link: url,
              tags: parseTags(tags),
              fields: { ...(existing?.fields ?? {}), platform: platform.trim(), format },
            },
            existing?.id,
          )
          goBack()
          notify('Idea saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('item', existing.id)
            goBack()
            notify('Idea removed')
          })
        }
        deleteLabel="Remove this idea?"
      >
        <Small>This is your own plan. Nothing is posted, scheduled or connected to any platform from here.</Small>
        <Field label="Title">
          <Input value={name} onChangeText={setName} maxLength={120} accessibilityLabel="Title" />
        </Field>
        <Field label="Idea or caption draft" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={2000} multiline accessibilityLabel="Idea or caption draft" />
        </Field>
        <Field label="Platform" optional>
          <View style={{ gap: space.s }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
              {platformChips.map((c) => (
                <Chip key={c} label={c} selected={platform === c} onPress={() => setPlatform(platform === c ? '' : c)} />
              ))}
            </View>
            <Input value={platform} onChangeText={setPlatform} maxLength={40} placeholder="Or type your own" accessibilityLabel="Platform" />
          </View>
        </Field>
        <Choices label="Format" optional options={formats} value={(formats as readonly string[]).includes(format) ? (format as (typeof formats)[number]) : ''} onChange={(f) => setFormat(format === f ? '' : f)} />
        <DateField label="Planned date" value={date} onChange={setDate} optional />
        <Choices label="Status" options={statuses} labels={statusLabels} value={state} onChange={setState} />
        {state === 'published' ? <DateField label="Date you posted it" value={postedOn} onChange={setPostedOn} optional /> : null}
        <Field label="Link to the post" optional>
          <Input value={link} onChangeText={setLink} maxLength={500} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="https://" accessibilityLabel="Link to the post" />
        </Field>
        <Field label="Tags" optional>
          <Input value={tags} onChangeText={setTags} maxLength={200} placeholder="Separate with commas" accessibilityLabel="Tags" />
        </Field>
      </FormSheet>
    </>
  )
}
