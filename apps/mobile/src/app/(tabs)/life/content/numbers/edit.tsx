import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { collection as contentCollection, platformSuggestions, statusOf } from '@/features/content'
import { collection, isWholeNumber, metrics, type MetricKey } from '@/features/numbers'
import { goBack, stripMeta } from '@/hooks'
import { blankItem, isDateKey, itemsIn, todayKey } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Chip, DateField, ErrorState, Field, FormSheet, Input, LoadingState, Screen, Small } from '@/ui'

// CONTENT-12 Add or edit one set of numbers she copied in by hand. Nothing is imported, and no rates, scores or advice are worked out.
export default function NumbersForm() {
  const p = usePalette()
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, status, reload, save, remove, notify } = useStore()
  const existing = itemsIn(items, collection).find((i) => i.id === id)
  const [refId, setRefId] = useState(existing?.refId ?? '')
  const [label, setLabel] = useState(existing?.name ?? '')
  const [platform, setPlatform] = useState(existing?.fields.platform ?? '')
  const [date, setDate] = useState(existing?.date || todayKey())
  const [values, setValues] = useState<Record<MetricKey, string>>(() => {
    const f = existing?.fields ?? {}
    return { views: f.views ?? '', likes: f.likes ?? '', comments: f.comments ?? '', shares: f.shares ?? '', saves: f.saves ?? '', followers: f.followers ?? '' }
  })
  const [notes, setNotes] = useState(existing?.notes ?? '')

  const heading = <Stack.Screen options={{ title: existing ? 'Edit numbers' : 'Add numbers' }} />
  if (status.state === 'error')
    return (
      <Screen>
        {heading}
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        {heading}
        <LoadingState rows={2} />
      </Screen>
    )

  const pieces = itemsIn(items, contentCollection)
  const published = pieces.filter((c) => statusOf(c) === 'published' || c.id === existing?.refId)
  const usedPlatforms = [...new Set([...itemsIn(items, collection).map((i) => i.fields.platform ?? ''), ...pieces.map((c) => c.fields.platform ?? '')].filter(Boolean))]
  const platformChips = [...platformSuggestions, ...usedPlatforms.filter((u) => !(platformSuggestions as readonly string[]).includes(u))]

  const pick = (c: (typeof pieces)[number]) => {
    if (refId === c.id) return setRefId('')
    setRefId(c.id)
    if (!platform.trim() && c.fields.platform) setPlatform(c.fields.platform)
  }

  return (
    <>
      {heading}
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!refId && !label.trim()) return 'Choose a post or type a label for these numbers.'
          if (!isDateKey(date)) return 'Pick the date you noted the numbers.'
          for (const m of metrics) {
            const v = values[m.key].trim()
            if (v && !isWholeNumber(v)) return `${m.label} must be a whole number, or left empty.`
          }
          const fields: Record<string, string> = { ...(existing?.fields ?? {}), platform: platform.trim() }
          for (const m of metrics) fields[m.key] = values[m.key].trim()
          await save(
            'item',
            {
              ...(existing ? stripMeta(existing) : blankItem(collection)),
              collection,
              refId,
              name: label.trim(),
              date,
              notes: notes.trim(),
              fields,
            },
            existing?.id,
          )
          goBack()
          notify('Numbers saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('item', existing.id)
            goBack()
            notify('Entry removed')
          })
        }
        deleteLabel="Remove these numbers?"
      >
        <Small>Copy the numbers from the platform yourself. Nothing is imported, and nothing is worked out from them.</Small>

        <View style={{ gap: space.s }}>
          <Text style={[type.small, { color: p.muted }]}>Post (optional)</Text>
          {published.length ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
              {published.map((c) => (
                <Chip key={c.id} label={c.name || 'Untitled'} selected={refId === c.id} onPress={() => pick(c)} />
              ))}
            </View>
          ) : (
            <Small>No content pieces are marked as published yet. You can type a label instead.</Small>
          )}
        </View>
        <Field label="Or your own label" optional>
          <Input value={label} onChangeText={setLabel} maxLength={80} placeholder="Reel from Saturday" accessibilityLabel="Your own label" />
        </Field>

        <View style={{ gap: space.s }}>
          <Text style={[type.small, { color: p.muted }]}>Platform (optional)</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
            {platformChips.map((c) => (
              <Chip key={c} label={c} selected={platform === c} onPress={() => setPlatform(platform === c ? '' : c)} />
            ))}
          </View>
          <Input value={platform} onChangeText={setPlatform} maxLength={40} placeholder="Or type your own" accessibilityLabel="Platform" />
        </View>

        <DateField label="Date you noted the numbers" value={date} onChange={setDate} />

        {metrics.map((m) => (
          <Field key={m.key} label={m.label} optional>
            <Input
              value={values[m.key]}
              onChangeText={(v) => setValues((cur) => ({ ...cur, [m.key]: v }))}
              keyboardType="number-pad"
              maxLength={12}
              placeholder="0"
              accessibilityLabel={m.label}
            />
          </Field>
        ))}

        <Field label="What you learned" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline accessibilityLabel="What you learned" />
        </Field>
      </FormSheet>
    </>
  )
}
