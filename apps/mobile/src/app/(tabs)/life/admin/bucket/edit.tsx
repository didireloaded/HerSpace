import { randomUUID } from 'expo-crypto'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { sameTheme, usedThemes } from '@/features/bucket'
import { goBack, stripMeta } from '@/hooks'
import { ChoiceChip } from '@/kit'
import { discardPhoto, keepFile } from '@/media'
import { blankItem, isDateKey, itemsIn, todayKey } from '@/model'
import { PhotoField } from '@/photo-field'
import { useStore } from '@/store'
import { space } from '@/theme'
import { DateField, ErrorState, Field, FieldLabel, FormSheet, Input, LoadingState, Screen, Small, SwitchField } from '@/ui'

// LIFE-08 dream editor. Everything is typed by her: no suggested dreams, no deadlines, no scoring. The photo stays on this phone.
export default function BucketEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, status, reload, save, remove, notify } = useStore()
  const existing = items.find((i) => i.id === id && i.collection === 'bucket')
  const [name, setName] = useState(existing?.name ?? '')
  const [theme, setTheme] = useState(existing?.fields.theme ?? '')
  const [why, setWhy] = useState(existing?.notes ?? '')
  const [step, setStep] = useState(existing?.fields.step ?? '')
  const [done, setDone] = useState(existing?.done ?? false)
  const [date, setDate] = useState(existing?.date ?? '')
  const [photo, setPhoto] = useState(existing?.photo ?? '')
  const [memory, setMemory] = useState(existing?.fields.memory ?? '')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Dream' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Dream' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  const themes = usedThemes(itemsIn(items, 'bucket'))

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit dream' : 'New dream' }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter the dream.'
          if (done && !isDateKey(date)) return 'Pick the date you did it.'
          const recordId = existing?.id ?? randomUUID()
          let stored = existing?.photo ?? ''
          if (done && photo !== stored) stored = photo ? keepFile(photo, recordId, 'items') : ''
          const base = existing ? stripMeta(existing) : blankItem('bucket')
          await save(
            'item',
            {
              ...base,
              collection: 'bucket',
              name: name.trim(),
              notes: why.trim(),
              done,
              date: done ? date : '',
              photo: stored,
              fields: {
                ...base.fields,
                theme: theme.trim(),
                step: step.trim(),
                memory: done ? memory.trim() : (base.fields.memory ?? ''),
              },
            },
            recordId,
          )
          if (existing?.photo && existing.photo !== stored) discardPhoto(existing.photo)
          goBack()
          notify('Dream saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('item', existing.id)
            discardPhoto(existing.photo)
            goBack()
            notify('Dream removed')
          })
        }
        deleteLabel="Remove this dream? Its photo is deleted from this phone too."
      >
        <Field label="The dream">
          <Input value={name} onChangeText={setName} maxLength={120} autoFocus={!existing} placeholder="Something you want to do" />
        </Field>
        <Field label="Theme" optional>
          <Input value={theme} onChangeText={setTheme} maxLength={40} placeholder="Travel, learning, people…" />
        </Field>
        {themes.length ? (
          <View style={{ gap: space.s }}>
            <FieldLabel label="Themes you have used" />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
              {themes.map((t) => (
                <ChoiceChip key={t} label={t} selected={sameTheme(t, theme)} onPress={() => setTheme(sameTheme(t, theme) ? '' : t)} />
              ))}
            </View>
          </View>
        ) : null}
        <Field label="Why it matters" optional>
          <Input value={why} onChangeText={setWhy} maxLength={600} multiline />
        </Field>
        <Field label="A first small step" optional>
          <Input value={step} onChangeText={setStep} maxLength={160} />
        </Field>
        <SwitchField
          label="Done"
          value={done}
          onChange={(v) => {
            setDone(v)
            if (v && !date) setDate(todayKey())
          }}
        />
        {done ? (
          <>
            <DateField label="Date you did it" value={date} onChange={setDate} />
            <PhotoField label="Photo" value={photo} onChange={setPhoto} />
            <Field label="A few words about it" optional>
              <Input value={memory} onChangeText={setMemory} maxLength={300} multiline />
            </Field>
          </>
        ) : (
          <Small>Nothing here has a deadline. Turn on Done when you have done it.</Small>
        )}
      </FormSheet>
    </>
  )
}
