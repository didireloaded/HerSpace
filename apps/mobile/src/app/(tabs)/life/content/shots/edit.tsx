import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { useRef, useState } from 'react'
import { View } from 'react-native'
import { goBack, stripMeta } from '@/hooks'
import { blankItem, isDateKey, itemsIn } from '@/model'
import { useStore } from '@/store'
import { space } from '@/theme'
import { Checkbox, DateField, ErrorState, Field, FieldLabel, FormSheet, IconButton, Input, LoadingState, MoveButtons, Screen, Small, TextAction, moveItem } from '@/ui'
import { MAX_SHOTS, newShotId, parseShots, serializeShots, SHOTLIST, type Shot } from '@/features/shots'

// CONTENT-05 Add or edit a shot list. Every shot is written by her: no suggestions, templates or camera.
export default function ShotListForm() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, status, reload, save, remove, notify } = useStore()
  const existing = id ? itemsIn(items, SHOTLIST).find((i) => i.id === id) : undefined
  const [name, setName] = useState(existing?.name ?? '')
  const [date, setDate] = useState(existing?.date ?? '')
  const [place, setPlace] = useState(existing?.fields.place ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [shots, setShots] = useState<Shot[]>(() => parseShots(existing))
  const [fresh, setFresh] = useState('')
  const seq = useRef(0)
  const update = (shotId: string, patch: Partial<Shot>) => setShots((all) => all.map((s) => (s.id === shotId ? { ...s, ...patch } : s)))

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Shot list' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Shot list' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit shot list' : 'New shot list' }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter a name for the shot list.'
          if (date && !isDateKey(date)) return 'Pick a valid shoot date or clear it.'
          const kept = shots.filter((s) => s.text.trim()).map((s) => ({ ...s, text: s.text.trim() }))
          const base = existing ? stripMeta(existing) : blankItem(SHOTLIST)
          await save(
            'item',
            {
              ...base,
              name: name.trim(),
              date,
              notes: notes.trim(),
              fields: { ...base.fields, place: place.trim(), shots: serializeShots(kept) },
            },
            existing?.id,
          )
          goBack()
          notify('Shot list saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('item', existing.id)
            router.dismissTo('/life/content/shots' as Href)
            notify('Shot list removed')
          })
        }
        deleteLabel="Remove this shot list and its shots?"
      >
        <Field label="Name">
          <Input value={name} onChangeText={setName} maxLength={80} autoFocus={!existing} />
        </Field>
        <DateField label="Shoot date" value={date} onChange={setDate} optional />
        <Field label="Location" optional>
          <Input value={place} onChangeText={setPlace} maxLength={100} />
        </Field>

        <View style={{ gap: space.xs }}>
          <FieldLabel label="Shots" optional />
          {shots.length === 0 ? <Small>Write each shot in your own words. Nothing is added for you.</Small> : null}
          {shots.map((shot, index) => (
            <View key={shot.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
              <Checkbox checked={shot.done} label={`Mark “${shot.text || `shot ${index + 1}`}” done`} onPress={() => update(shot.id, { done: !shot.done })} />
              <Input
                value={shot.text}
                onChangeText={(text) => update(shot.id, { text })}
                accessibilityLabel={`Shot ${index + 1}`}
                maxLength={160}
                style={{ flex: 1 }}
              />
              <MoveButtons label={shot.text || `shot ${index + 1}`} index={index} count={shots.length} onMove={(a, b) => setShots((all) => moveItem(all, a, b))} />
              <IconButton icon="x" label={`Remove shot ${index + 1}`} onPress={() => setShots((all) => all.filter((s) => s.id !== shot.id))} />
            </View>
          ))}
          {shots.length < MAX_SHOTS ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s }}>
              <Input
                value={fresh}
                onChangeText={setFresh}
                accessibilityLabel="New shot"
                placeholder="Describe a shot"
                maxLength={160}
                style={{ flex: 1 }}
                returnKeyType="done"
                onSubmitEditing={addShot}
              />
              <TextAction icon="plus" onPress={addShot}>
                Add
              </TextAction>
            </View>
          ) : (
            <Small>A list holds up to {MAX_SHOTS} shots.</Small>
          )}
        </View>

        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={2000} multiline />
        </Field>
      </FormSheet>
    </>
  )

  function addShot() {
    const text = fresh.trim()
    if (!text) return
    seq.current += 1
    setShots((all) => [...all, { id: newShotId(seq.current), text, done: false }])
    setFresh('')
  }
}
